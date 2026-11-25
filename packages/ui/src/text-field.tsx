"use client";

import { Field } from "@base-ui/react/field";
import { useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";

import { cn } from "./cn.js";
import {
  controlClass,
  FieldFrame,
  fieldButton,
  FieldShell,
  mergeRefs,
  type FieldShellProps,
  type FieldSize,
  type FieldVariant,
} from "./field.js";
import { ClearIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type TextFieldType = "text" | "email" | "password" | "number" | "tel";

interface TextFieldOwnProps extends FieldShellProps {
  /** `sm` · `md` · `lg`: the frame's height. Text stays body size. */
  size?: FieldSize;
  /** `outlined` (forms) · `filled` · `borderless`. */
  variant?: FieldVariant;
  /** Inside the frame, before the text: an icon or a unit. */
  prefix?: ReactNode;
  /** Inside the frame, after the text: an icon, a unit, a small IconButton. */
  suffix?: ReactNode;
  /** Outside the frame, joined to its start ("https://"). */
  addonBefore?: ReactNode;
  /** Outside the frame, joined to its end (".thichhoc.com"). */
  addonAfter?: ReactNode;
  /** A clear button while there is text (not when disabled or read-only). */
  clearable?: boolean;
  /** After the clear button emptied the field. */
  onClear?: () => void;
  /** Accessible name of the clear button (default: the theme's `clear`). */
  clearLabel?: string;
  /** Character count under the field, end-aligned ("12/100" with `maxLength`). */
  counter?: boolean;
  /** A textarea instead of an input. */
  multiline?: boolean;
  /** Visible lines when `multiline` (the minimum with `autosize`). */
  rows?: number;
  /** Multiline grows with its text from `rows` to `maxRows`, then scrolls; no resize handle. */
  autosize?: boolean;
  /** Cap for `autosize`. */
  maxRows?: number;
  type?: TextFieldType;
  value?: string;
  defaultValue?: string;
  /** Called with the new text on every edit. Native `onChange` still works too. */
  onValueChange?: (value: string) => void;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

/** Hooks the fields built on TextField use; not part of the public props. */
interface TextFieldInternals {
  /** After the hint / error (PasswordField's meter, SearchField's recent list). */
  below?: ReactNode;
  /** In the frame before the clear button and suffix (a spinner, a reveal toggle). */
  trailing?: ReactNode;
  /** Extra hidden description. */
  srDescription?: string;
  /** `aria-busy` on the frame. */
  busy?: boolean;
}

export type TextFieldProps = TextFieldOwnProps &
  Omit<ComponentPropsWithRef<"input">, keyof TextFieldOwnProps | "children" | "size">;

/** Grows a textarea to its content between `rows` and `maxRows` lines. */
function useAutosize(el: HTMLTextAreaElement | null, on: boolean, value: string, rows: number, maxRows?: number) {
  useLayoutEffect(() => {
    if (!on || !el) return;
    const style = getComputedStyle(el);
    const line = parseFloat(style.lineHeight) || 0;
    const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    el.style.height = "auto";
    const min = rows * line + pad;
    const max = maxRows ? maxRows * line + pad : Infinity;
    el.style.height = `${Math.min(Math.max(el.scrollHeight, min), max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [el, on, value, rows, maxRows]);
}

/** A labelled text input or textarea. Spec: docs/components/text-field.md. */
export function TextField(props: TextFieldProps) {
  return <TextFieldBase {...props} />;
}

/** TextField plus the internal hooks PasswordField, SearchField and Mentions use. Not exported from the package. */
export function TextFieldBase({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  variant = "outlined",
  prefix,
  suffix,
  addonBefore,
  addonAfter,
  clearable = false,
  onClear,
  clearLabel,
  counter = false,
  multiline = false,
  rows = 3,
  autosize = false,
  maxRows,
  type = "text",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  maxLength,
  name,
  className,
  below,
  trailing,
  srDescription,
  busy,
  ref,
  ...rest
}: Omit<TextFieldProps, "type"> & TextFieldInternals & { type?: TextFieldType | "search" }) {
  const s = useStrings();
  const invalid = !!error;
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const local = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [textarea, setTextarea] = useState<HTMLTextAreaElement | null>(null);
  useAutosize(textarea, multiline && autosize, current, rows, maxRows);

  function change(next: string) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  const clear =
    clearable && !disabled && !readOnly && current.length > 0 ? (
      <button
        type="button"
        aria-label={clearLabel ?? s.clear}
        className={fieldButton}
        // keep the focus in the input
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          change("");
          onClear?.();
          local.current?.focus();
        }}
      >
        <ClearIcon aria-hidden />
      </button>
    ) : null;

  const end = trailing || clear || suffix;
  const limit = counter && maxLength !== undefined ? formatString(s.maxLength, { max: maxLength }) : undefined;
  const description = [limit, srDescription].filter(Boolean).join(". ") || undefined;

  return (
    <FieldShell
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      disabled={disabled}
      name={name}
      className={className}
      aside={counter ? (maxLength !== undefined ? `${current.length}/${maxLength}` : `${current.length}`) : undefined}
      srDescription={description}
      below={below}
    >
      <FieldFrame
        size={size}
        variant={variant}
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        multiline={multiline}
        prefix={prefix}
        suffix={
          end ? (
            <>
              {trailing}
              {clear}
              {suffix}
            </>
          ) : undefined
        }
        addonBefore={addonBefore}
        addonAfter={addonAfter}
        busy={busy}
      >
        <Field.Control
          {...rest}
          ref={mergeRefs<HTMLInputElement>(
            ref,
            local as never,
            multiline ? (setTextarea as never) : undefined,
          )}
          type={multiline ? undefined : type}
          value={current}
          onValueChange={(v) => change(v)}
          readOnly={readOnly}
          maxLength={maxLength}
          render={multiline ? <textarea rows={rows} /> : undefined}
          className={cn(controlClass(multiline), multiline && (autosize ? "resize-none" : "resize-y"))}
        />
      </FieldFrame>
    </FieldShell>
  );
}
