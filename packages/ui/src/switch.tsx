"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useId, type ReactNode } from "react";

import { focusRingWithin } from "./classes.js";
import { cn } from "./cn.js";

export interface SwitchProps {
  /** The setting, also the accessible name. */
  label: ReactNode;
  /** A second line under the label, linked as the accessible description. */
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  /** Fires on every flip. The setting applies now — there is no Save step. */
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;
  /** Layout only, applied to the row. */
  className?: string;
}

/**
 * An on/off switch for a setting that applies immediately: label on the start side, switch on the end, the whole row
 * flips it. Spec: docs/components/switch.md.
 */
export function Switch({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  readOnly,
  name,
  className,
}: SwitchProps) {
  const id = useId();
  return (
    <label
      className={cn(
        "group flex min-h-hit min-w-0 items-center justify-between gap-4 rounded-sm py-2",
        disabled ? "cursor-not-allowed" : "cursor-pointer",
        focusRingWithin,
        className,
      )}
    >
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
      <BaseSwitch.Root
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange ? (v) => onCheckedChange(v) : undefined}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-description` : undefined}
        className={cn(
          // track 44 × 24 (11 × 6 units), thumb 20 with a 2 inset
          "relative flex h-6 w-11 shrink-0 rounded-pill bg-rule-strong p-0.5 outline-none",
          "transition-colors duration-(--duration-fast) ease-standard",
          "data-checked:bg-accent data-disabled:opacity-45",
        )}
      >
        <BaseSwitch.Thumb
          className={cn(
            "size-5 rounded-pill bg-paper-card shadow-1",
            "transition-transform duration-(--duration-fast) ease-standard",
            "data-checked:translate-x-5 data-checked:bg-on-accent",
          )}
        />
      </BaseSwitch.Root>
    </label>
  );
}
