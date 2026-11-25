"use client";

import { Field } from "@base-ui/react/field";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel, focusRingWithin, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

export type TextFieldType = "text" | "email" | "password" | "number" | "tel";

interface TextFieldOwnProps {
  /** Visible label above the field, also its accessible name. */
  label: string;
  /** Helper text under the field. Replaced by `error` while there is one. */
  hint?: ReactNode;
  /** What to fix, short ("Email chưa đúng định dạng"). Marks the field invalid and is announced. Empty = no error. */
  error?: string;
  /** Inside the frame, before the text: an icon or a unit. */
  prefix?: ReactNode;
  /** Inside the frame, after the text: an icon, a unit, a small IconButton. */
  suffix?: ReactNode;
  /** A textarea instead of an input; grows from `rows` lines and can be resized vertically. */
  multiline?: boolean;
  /** Visible lines when `multiline`. */
  rows?: number;
  type?: TextFieldType;
  value?: string;
  defaultValue?: string;
  /** Called with the new text on every edit. Native `onChange` still works too. */
  onValueChange?: (value: string) => void;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

export type TextFieldProps = TextFieldOwnProps &
  Omit<ComponentPropsWithRef<"input">, keyof TextFieldOwnProps | "children" | "size">;

/** A labelled text input or textarea. Spec: docs/components/text-field.md. */
export function TextField({
  label,
  hint,
  error,
  prefix,
  suffix,
  multiline = false,
  rows = 3,
  type = "text",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  name,
  className,
  ...rest
}: TextFieldProps) {
  const invalid = !!error;
  return (
    <Field.Root invalid={invalid} disabled={disabled} name={name} className={cn("flex min-w-0 flex-col", className)}>
      <Field.Label className={cn(fieldLabel, "mb-1.5")}>{label}</Field.Label>
      <div
        // a compact Space squares this frame's inner corners
        data-th-join=""
        className={cn(
          "flex w-full min-w-0 gap-2 rounded-md border px-3",
          multiline ? "items-start" : "h-control-md items-center",
          transitionColors,
          disabled
            ? "cursor-not-allowed border-rule bg-paper-shade text-ink-faint"
            : cn(
                "text-ink",
                readOnly ? "bg-paper-shade" : "bg-paper-card",
                invalid ? "border-danger" : "border-rule-strong focus-within:border-accent",
              ),
          // focus on the input (any focus: a text input always matches :focus-visible) draws the shared ring around the frame
          focusRingWithin,
          "[&_svg]:size-icon",
        )}
      >
        {prefix && <span className={cn("inline-flex shrink-0 text-ink-faint", multiline && "py-2.5")}>{prefix}</span>}
        <Field.Control
          {...rest}
          type={multiline ? undefined : type}
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange ? (v) => onValueChange(v) : undefined}
          readOnly={readOnly}
          render={multiline ? <textarea rows={rows} /> : undefined}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-body text-inherit outline-none placeholder:text-ink-faint",
            "disabled:cursor-not-allowed",
            multiline ? "resize-y py-2.5" : "h-full",
          )}
        />
        {suffix && <span className={cn("inline-flex shrink-0 text-ink-faint", multiline && "py-2.5")}>{suffix}</span>}
      </div>
      {!invalid && hint && <Field.Description className={cn(fieldHint, "mt-1.5")}>{hint}</Field.Description>}
      {/* Always mounted, so a new error is announced when it appears. */}
      <div aria-live="polite">
        {invalid && (
          <Field.Error match className={cn(fieldError, "mt-1.5")}>
            {error}
          </Field.Error>
        )}
      </div>
    </Field.Root>
  );
}
