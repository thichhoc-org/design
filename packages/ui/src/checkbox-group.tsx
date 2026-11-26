"use client";

import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { useId, useState, type ReactNode } from "react";

import { Checkbox } from "./checkbox.js";
import { fieldError, fieldHint, fieldLabel } from "./classes.js";
import { cn } from "./cn.js";
import { useStrings } from "./theme-provider.js";

export interface CheckboxOption<T extends string = string> {
  value: T;
  label: ReactNode;
  /** A second line under the label, linked as its accessible description. */
  description?: ReactNode;
  disabled?: boolean;
}

export interface CheckboxGroupProps<T extends string = string> {
  /** The question, shown above the options and naming the group. */
  label: string;
  /** Keep the label as the group's accessible name only (a FormField draws it). */
  hideLabel?: boolean;
  options: readonly CheckboxOption<T>[];
  /** The ticked values. */
  value?: readonly T[];
  defaultValue?: readonly T[];
  /** Called with the ticked values, in option order. */
  onValueChange?: (value: T[]) => void;
  /**
   * A parent checkbox that ticks / unticks every enabled option; checked when all are, mixed when some are. A string
   * replaces its label (default "Chọn tất cả").
   */
  selectAll?: boolean | string;
  /** `vertical` (the default) or `horizontal`, which wraps — for short options (weekdays). */
  orientation?: "vertical" | "horizontal";
  /** Helper text under the group; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short ("Chọn ít nhất một môn"). Describes the group and is announced. */
  error?: string;
  disabled?: boolean;
  /** Submitted with a form under this name, once per ticked value. */
  name?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

/**
 * Pick any number of a few options, with an optional "select all" parent. Spec: docs/components/checkbox-group.md.
 */
export function CheckboxGroup<T extends string = string>({
  label,
  hideLabel = false,
  options,
  value,
  defaultValue,
  onValueChange,
  selectAll = false,
  orientation = "vertical",
  hint,
  error,
  disabled = false,
  name,
  className,
}: CheckboxGroupProps<T>) {
  const id = useId();
  const s = useStrings();
  const [own, setOwn] = useState<readonly T[]>(defaultValue ?? []);
  const current = value ?? own;
  const invalid = !!error;
  const horizontal = orientation === "horizontal";

  // Keep option order, whatever order the values were ticked in.
  const commit = (next: readonly string[]) => {
    const ordered = options.filter((o) => next.includes(o.value)).map((o) => o.value);
    if (value === undefined) setOwn(ordered);
    onValueChange?.(ordered);
  };

  const enabled = options.filter((o) => !o.disabled && !disabled);
  const ticked = enabled.filter((o) => current.includes(o.value)).length;
  const all = enabled.length > 0 && ticked === enabled.length;
  const some = ticked > 0 && !all;
  const toggleAll = (on: boolean) => {
    const locked = options.filter((o) => (o.disabled || disabled) && current.includes(o.value)).map((o) => o.value);
    commit(on ? [...locked, ...enabled.map((o) => o.value)] : locked);
  };

  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>
        {label}
      </span>
      <BaseCheckboxGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        value={[...current]}
        onValueChange={commit}
        disabled={disabled}
        className="flex min-w-0 flex-col"
      >
        {selectAll !== false && (
          <Checkbox
            label={typeof selectAll === "string" ? selectAll : s.selectAll}
            checked={all}
            indeterminate={some}
            disabled={disabled || enabled.length === 0}
            onCheckedChange={toggleAll}
          />
        )}
        <div
          className={cn(
            "flex min-w-0",
            horizontal ? "flex-row flex-wrap gap-x-6" : "flex-col",
            // options sit under the parent, indented to its label
            selectAll !== false && "ps-8",
          )}
        >
          {options.map((o) => (
            <Checkbox
              key={o.value}
              value={o.value}
              name={name}
              label={o.label}
              description={o.description}
              disabled={disabled || o.disabled}
            />
          ))}
        </div>
      </BaseCheckboxGroup>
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
  );
}
