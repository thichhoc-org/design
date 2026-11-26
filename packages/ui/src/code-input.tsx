"use client";

import { Field } from "@base-ui/react/field";
import { useState, type Ref } from "react";

import { cn } from "./cn.js";
import { FieldShell, type FieldShellProps } from "./field.js";

/** Typed or pasted text → the code: digits only, cut to `length` ("739 204", "739-204" → "739204"). Flutter `ThCodeInput.normalize`. */
export function normalizeCode(input: string, length: number): string {
  return input.replace(/\D/g, "").slice(0, length);
}

export interface CodeInputProps extends FieldShellProps {
  /** Number of cells. */
  length?: number;
  value?: string;
  defaultValue?: string;
  /** With the normalised value. */
  onValueChange?: (value: string) => void;
  /** Once all `length` digits are in (typed or pasted), e.g. to submit. */
  onComplete?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  name?: string;
  ref?: Ref<HTMLInputElement>;
  /** Layout only. */
  className?: string;
}

/**
 * A one-time code in cells (ported from thichhoc-class): one real input lies transparent over the drawn cells —
 * typing fills the next cell, Backspace empties the last, pasting a whole code anywhere fills the row, and the
 * phone's one-time-code suggestion works. Spec: docs/components/code-input.md.
 */
export function CodeInput({
  label,
  hideLabel,
  hint,
  error,
  length = 6,
  value,
  defaultValue,
  onValueChange,
  onComplete,
  disabled = false,
  autoFocus = false,
  name,
  ref,
  className,
}: CodeInputProps) {
  const [inner, setInner] = useState(() => normalizeCode(defaultValue ?? "", length));
  const digits = normalizeCode(value ?? inner, length);
  const [focused, setFocused] = useState(false);
  const invalid = !!error;
  const active = Math.min(digits.length, length - 1);

  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} disabled={disabled} name={name} className={className}>
      <div className="relative w-fit max-w-full">
        <div aria-hidden className="flex gap-2">
          {Array.from({ length }, (_, i) => {
            const ch = digits[i] ?? "";
            const current = focused && !disabled && i === active;
            return (
              <span
                key={i}
                data-th-cell={ch ? "filled" : "empty"}
                className={cn(
                  "grid h-control-lg w-control-md min-w-0 shrink place-items-center rounded-md border text-h3 tabular-nums",
                  "transition-[border-color,color] duration-(--duration-fast) ease-standard",
                  disabled
                    ? "border-rule bg-paper-shade text-ink-faint"
                    : cn(
                        "bg-paper-card",
                        invalid ? "border-danger text-ink" : ch ? "border-accent text-accent" : current ? "border-accent text-ink" : "border-rule-strong text-ink",
                      ),
                  // the cell waiting for the next digit wears the focus ring
                  current &&
                    "outline-solid outline-(length:--focus-inner-width) outline-focus-inner outline-offset-(--focus-offset) ring-(length:--focus-spread) ring-focus-halo",
                )}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <Field.Control
          ref={ref}
          value={digits}
          autoFocus={autoFocus}
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="go"
          spellCheck={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onValueChange={(raw) => {
            const next = normalizeCode(raw, length);
            if (next === digits) return;
            if (value === undefined) setInner(next);
            onValueChange?.(next);
            if (next.length === length) onComplete?.(next);
          }}
          // the caret always sits at the end: typing more fills the next cell
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
          }}
          className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        />
      </div>
    </FieldShell>
  );
}
