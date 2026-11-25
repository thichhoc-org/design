"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { useId, type ReactNode } from "react";

import { focusRingWithin, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, MinusIcon } from "./icons.js";

export interface CheckboxProps {
  /** The option, also the accessible name. */
  label: ReactNode;
  /** A second line under the label, linked as the accessible description. */
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Mixed: some of a group is ticked. Shows a dash; announced as "mixed". */
  indeterminate?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  /** Submitted when ticked (defaults to "on"). */
  value?: string;
  /** Layout only, applied to the row. */
  className?: string;
}

/** A tick box with its label; the whole row toggles it. Spec: docs/components/checkbox.md. */
export function Checkbox({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  indeterminate = false,
  disabled = false,
  readOnly,
  required,
  name,
  value,
  className,
}: CheckboxProps) {
  const id = useId();
  return (
    <label
      className={cn(
        "group flex min-h-hit min-w-0 items-start gap-3 rounded-sm py-2.5",
        disabled ? "cursor-not-allowed" : "cursor-pointer",
        focusRingWithin,
        className,
      )}
    >
      <BaseCheckbox.Root
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange ? (v) => onCheckedChange(v) : undefined}
        indeterminate={indeterminate}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
        value={value}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-description` : undefined}
        className={cn(
          // a 20 box (icon size), nudged to sit on the first line of a body-text label
          "mt-0.5 grid size-icon shrink-0 place-items-center rounded-sm border-2 border-rule-strong bg-paper-card text-on-accent outline-none",
          transitionColors,
          "data-checked:border-accent data-checked:bg-accent data-indeterminate:border-accent data-indeterminate:bg-accent",
          "group-hover:border-accent",
          "data-disabled:border-rule data-disabled:bg-paper-shade data-disabled:data-checked:bg-rule-strong data-disabled:data-checked:border-rule-strong",
        )}
      >
        <BaseCheckbox.Indicator className="flex data-unchecked:hidden">
          {indeterminate ? (
            <MinusIcon aria-hidden strokeWidth={3} className="size-icon-sm" />
          ) : (
            <CheckIcon aria-hidden strokeWidth={3} className="size-icon-sm" />
          )}
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      <span className={cn("flex min-w-0 flex-col", disabled && "opacity-45")}>
        <span id={`${id}-label`} className="text-body text-ink">
          {label}
        </span>
        {description && (
          <span id={`${id}-description`} className="text-small text-ink-faint">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
