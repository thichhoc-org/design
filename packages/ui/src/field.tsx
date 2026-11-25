"use client";

/*
 * The parts every text-like field shares (TextField, PasswordField, SearchField, NumberField, Autocomplete,
 * Mentions): the label / hint / error shell on Base UI `Field`, and the frame with its sizes, variants, prefix /
 * suffix and joined addons. Spec: docs/components/text-field.md.
 */
import { Field } from "@base-ui/react/field";
import type { MouseEvent, ReactNode, Ref, RefCallback } from "react";

import { fieldError, fieldHint, fieldLabel, focusRingWithin, hitPadY, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

/** Field height: `control-sm` (36) · `control-md` (44) · `control-lg` (52), following density. Flutter `ThFieldSize`. */
export type FieldSize = "sm" | "md" | "lg";

/** `outlined` (forms, the default) · `filled` (dense panels) · `borderless` (inline editing). Flutter `ThFieldVariant`. */
export type FieldVariant = "outlined" | "filled" | "borderless";

const heights: Record<FieldSize, string> = { sm: "h-control-sm", md: "h-control-md", lg: "h-control-lg" };
const padX: Record<FieldSize, string> = { sm: "px-2.5", md: "px-3", lg: "px-4" };

/** Props every field shares, so Form and the other fields can rely on the same names. */
export interface FieldShellProps {
  /** Visible label above the field, also its accessible name. */
  label: string;
  /** Keep the label as the accessible name only. */
  hideLabel?: boolean;
  /** Helper text under the field. Replaced by `error` while there is one. */
  hint?: ReactNode;
  /** What to fix, short. Marks the field invalid and is announced. Empty = no error. */
  error?: string;
}

interface ShellProps extends FieldShellProps {
  disabled?: boolean;
  name?: string;
  /** End-aligned under the field, beside the hint (the character counter). Hidden from screen readers. */
  aside?: ReactNode;
  /** Extra accessible description, not shown (the counter's limit, a unit). */
  srDescription?: string;
  /** Under the hint / error (a strength meter, recent searches). */
  below?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Label, control, hint or error (in an always-mounted live region), on Base UI `Field`. */
export function FieldShell({
  label,
  hideLabel = false,
  hint,
  error,
  disabled,
  name,
  aside,
  srDescription,
  below,
  className,
  children,
}: ShellProps) {
  const invalid = !!error;
  return (
    <Field.Root invalid={invalid} disabled={disabled} name={name} className={cn("flex min-w-0 flex-col", className)}>
      <Field.Label className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>{label}</Field.Label>
      {children}
      {srDescription && <Field.Description className="sr-only">{srDescription}</Field.Description>}
      {((!invalid && hint) || aside != null) && (
        <div className="mt-1.5 flex items-start gap-3">
          {!invalid && hint && <Field.Description className={cn(fieldHint, "min-w-0 flex-1")}>{hint}</Field.Description>}
          {aside != null && (
            <span aria-hidden className={cn(fieldHint, "ms-auto shrink-0 tabular-nums")}>
              {aside}
            </span>
          )}
        </div>
      )}
      {/* Always mounted, so a new error is announced when it appears. */}
      <div aria-live="polite">
        {invalid && (
          <Field.Error match className={cn(fieldError, "mt-1.5")}>
            {error}
          </Field.Error>
        )}
      </div>
      {below}
    </Field.Root>
  );
}

export interface FieldFrameProps {
  size?: FieldSize;
  variant?: FieldVariant;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  multiline?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
  addonBefore?: ReactNode;
  addonAfter?: ReactNode;
  /** `aria-busy` on the frame (a loading search). */
  busy?: boolean;
  /** Classes for the frame itself (not the addon row). */
  frameClassName?: string;
  children: ReactNode;
}

const affix = (multiline: boolean) => cn("relative inline-flex shrink-0 items-center text-ink-faint", multiline && "py-2.5");

/**
 * The bordered box around a field's control, with prefix / suffix inside and addons joined outside. A press anywhere
 * on the frame focuses the control; `sm` pads the hit area to 44 vertically.
 */
export function FieldFrame({
  size = "md",
  variant = "outlined",
  invalid = false,
  disabled = false,
  readOnly = false,
  multiline = false,
  prefix,
  suffix,
  addonBefore,
  addonAfter,
  busy,
  frameClassName,
  children,
}: FieldFrameProps) {
  const before = addonBefore != null && addonBefore !== false;
  const after = addonAfter != null && addonAfter !== false;
  const edge = disabled
    ? variant === "outlined"
      ? "border-rule"
      : "border-transparent"
    : invalid
      ? "border-danger"
      : cn(
          variant === "outlined" ? "border-rule-strong" : "border-transparent",
          variant === "filled" && "hover:border-rule-strong",
          "focus-within:border-accent",
        );
  const fill = disabled || readOnly
    ? variant === "borderless"
      ? "bg-transparent"
      : "bg-paper-shade"
    : variant === "outlined"
      ? "bg-paper-card"
      : variant === "filled"
        ? "bg-paper-shade"
        : "bg-transparent";

  function focusControl(e: MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, button, a, [role=button]")) return;
    const control = e.currentTarget.querySelector<HTMLElement>("input:not([type=hidden]), textarea");
    if (!control || disabled) return;
    e.preventDefault();
    control.focus();
  }

  const frame = (
    <div
      // a compact Space squares this frame's inner corners
      data-th-join=""
      aria-busy={busy || undefined}
      onMouseDown={focusControl}
      className={cn(
        "relative flex w-full min-w-0 gap-2 border",
        padX[size],
        !before && "rounded-s-md",
        !after && "rounded-e-md",
        before && "-ms-px",
        multiline ? "items-start" : cn(heights[size], "items-center"),
        size === "sm" && !multiline && hitPadY,
        transitionColors,
        fill,
        edge,
        disabled ? "cursor-not-allowed text-ink-faint" : "cursor-text text-ink",
        // focus on the input (any focus: a text input always matches :focus-visible) draws the shared ring around the frame
        focusRingWithin,
        "focus-within:z-10",
        "[&_svg]:size-icon",
        frameClassName,
      )}
    >
      {prefix != null && prefix !== false && <span className={affix(multiline)}>{prefix}</span>}
      {children}
      {suffix != null && suffix !== false && <span className={affix(multiline)}>{suffix}</span>}
    </div>
  );
  if (!before && !after) return frame;
  const addon = (start: boolean) =>
    cn(
      "flex shrink-0 items-center border bg-paper-shade text-body text-ink-soft",
      padX[size],
      !multiline && heights[size],
      start ? "rounded-s-md" : "-ms-px rounded-e-md",
      disabled ? "border-rule" : "border-rule-strong",
      "[&_svg]:size-icon",
    );
  return (
    <div className="flex w-full min-w-0 items-stretch">
      {before && (
        <span data-th-join="" className={addon(true)}>
          {addonBefore}
        </span>
      )}
      {frame}
      {after && (
        <span data-th-join="" className={addon(false)}>
          {addonAfter}
        </span>
      )}
    </div>
  );
}

/** The class string of a field's `<input>` / `<textarea>` inside a FieldFrame. */
export function controlClass(multiline = false): string {
  return cn(
    // relative: stays above the frame's hit-area pad
    "relative min-w-0 flex-1 bg-transparent text-body text-inherit outline-none placeholder:text-ink-faint",
    "disabled:cursor-not-allowed",
    multiline ? "py-2.5" : "h-full",
  );
}

/** A small ghost button inside a field (clear, reveal, steppers): icon size, 44 hit area. */
export const fieldButton = cn(
  "relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-sm text-ink-faint outline-none",
  "before:absolute before:-inset-1.5",
  "hover:bg-paper-shade hover:text-ink focus-visible:bg-paper-shade focus-visible:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-45",
  transitionColors,
);

/** One ref callback that feeds several refs. */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const r of refs) {
      if (typeof r === "function") r(node);
      else if (r) (r as { current: T | null }).current = node;
    }
  };
}
