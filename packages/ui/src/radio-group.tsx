"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useId, type ReactNode } from "react";

import { fieldError, fieldLabel, focusRingWithin, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

export interface RadioOption<T extends string = string> {
  value: T;
  label: ReactNode;
  /** A second line, linked as the option's accessible description. */
  description?: ReactNode;
  disabled?: boolean;
}

/** `list`: plain rows with a dot. `cards`: bordered tiles (the RadioCard look) for choices with consequences. */
export type RadioGroupLayout = "list" | "cards";

export interface RadioGroupProps<T extends string = string> {
  /** The question, shown above the options and used as the group's name. */
  label: string;
  options: readonly RadioOption<T>[];
  layout?: RadioGroupLayout;
  value?: T | null;
  defaultValue?: T | null;
  onValueChange?: (value: T) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  /** What to fix, short ("Chọn một gói"). Announced. */
  error?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

/**
 * Pick one of a few options. Keyboard: Tab enters on the chosen option, arrows move and choose.
 * Spec: docs/components/radio-group.md.
 */
export function RadioGroup<T extends string = string>({
  label,
  options,
  layout = "list",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly,
  required,
  name,
  error,
  className,
}: RadioGroupProps<T>) {
  const id = useId();
  const cards = layout === "cards";
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, "mb-1.5")}>
        {label}
      </span>
      <BaseRadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => onValueChange?.(v as T)}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
        className={cn("flex flex-col", cards && "gap-2")}
      >
        {options.map((o, i) => {
          const off = disabled || o.disabled;
          const labelId = `${id}-l${i}`;
          const descriptionId = o.description ? `${id}-d${i}` : undefined;
          return (
            <label
              key={o.value}
              className={cn(
                "group flex min-h-hit min-w-0 items-start gap-3",
                off ? "cursor-not-allowed" : "cursor-pointer",
                focusRingWithin,
                cards
                  ? cn(
                      "rounded-lg border bg-paper-card p-4",
                      transitionColors,
                      "has-data-checked:border-accent has-data-checked:bg-accent-soft",
                      error ? "border-danger" : "border-rule-strong",
                      !off && "hover:border-accent",
                    )
                  : "rounded-sm py-2.5",
              )}
            >
              <Radio.Root
                value={o.value}
                disabled={o.disabled}
                aria-labelledby={labelId}
                aria-describedby={descriptionId}
                className={cn(
                  "mt-0.5 grid size-icon shrink-0 place-items-center rounded-pill border-2 border-rule-strong bg-paper-card outline-none",
                  transitionColors,
                  "data-checked:border-accent group-hover:border-accent",
                  "data-disabled:border-rule data-disabled:bg-paper-shade",
                )}
              >
                <Radio.Indicator className="size-2.5 rounded-pill bg-accent data-unchecked:hidden" />
              </Radio.Root>
              <span className={cn("flex min-w-0 flex-col", off && "opacity-45")}>
                <span id={labelId} className={cn("text-body text-ink", cards && "font-semibold")}>
                  {o.label}
                </span>
                {o.description && (
                  <span id={descriptionId} className="text-small text-ink-soft">
                    {o.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </BaseRadioGroup>
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
