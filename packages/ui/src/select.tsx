"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { tokens } from "@thichhoc/tokens";
import { useId, type ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel, focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, ChevronDownIcon } from "./icons.js";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  /** Visible label above the field, also its accessible name. */
  label: string;
  /** Keep the label as the accessible name only (a FormField draws it). */
  hideLabel?: boolean;
  options: readonly SelectOption<T>[];
  /** Shown while nothing is chosen ("Chọn lớp"). */
  placeholder?: string;
  /** Helper text under the field; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short. Marks the field invalid and is announced. */
  error?: string;
  /** Controlled value; `null` = nothing chosen. */
  value?: T | null;
  defaultValue?: T | null;
  onValueChange?: (value: T) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submitted with a form under this name. */
  name?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

/**
 * A labelled single-choice field with its own menu (not the OS one). Keyboard: Enter / Space / ↓ open, ↑↓ move,
 * Enter picks, Esc closes and returns focus. Spec: docs/components/select.md.
 */
export function Select<T extends string = string>({
  label,
  hideLabel = false,
  options,
  placeholder,
  hint,
  error,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  className,
}: SelectProps<T>) {
  const id = useId();
  const invalid = !!error;
  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <BaseSelect.Root<T>
      items={options}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => {
        if (v !== null) onValueChange?.(v);
      }}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      name={name}
    >
      <div className={cn("flex min-w-0 flex-col", className)}>
        <BaseSelect.Label className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>{label}</BaseSelect.Label>
        <BaseSelect.Trigger
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            "group flex h-control-md w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border bg-paper-card px-3 text-left text-body text-ink",
            transitionColors,
            focusRing,
            invalid ? "border-danger" : "border-rule-strong focus-visible:border-accent data-popup-open:border-accent",
            "data-readonly:cursor-default data-readonly:bg-paper-shade",
            "data-disabled:cursor-not-allowed data-disabled:border-rule data-disabled:bg-paper-shade data-disabled:text-ink-faint",
          )}
        >
          <BaseSelect.Value
            placeholder={placeholder}
            className="min-w-0 flex-1 truncate data-placeholder:text-ink-faint"
          />
          <BaseSelect.Icon className="flex shrink-0 text-ink-faint transition-transform duration-(--duration-fast) ease-standard group-data-popup-open:rotate-180">
            <ChevronDownIcon aria-hidden className="size-icon" />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        {!invalid && hint && (
          <p id={`${id}-hint`} className={cn(fieldHint, "mt-1.5")}>
            {hint}
          </p>
        )}
        <div aria-live="polite">
          {invalid && (
            <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
              {error}
            </p>
          )}
        </div>
      </div>
      <BaseSelect.Portal>
        <BaseSelect.Positioner alignItemWithTrigger={false} side="bottom" align="start" sideOffset={tokens.space.unit} className="z-50 outline-none">
          <BaseSelect.Popup
            className={cn(
              "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            <BaseSelect.List className="outline-none">
              {options.map((o) => (
                <BaseSelect.Item
                  key={o.value}
                  value={o.value}
                  label={o.label}
                  disabled={o.disabled}
                  className={cn(
                    "flex min-h-hit cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-body outline-none select-none",
                    "data-highlighted:bg-paper-shade data-selected:font-semibold data-selected:text-accent",
                    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
                  )}
                >
                  <BaseSelect.ItemText className="min-w-0 flex-1 truncate">{o.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="flex shrink-0 text-accent">
                    <CheckIcon aria-hidden className="size-icon" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
