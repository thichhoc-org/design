"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import type { ReactNode, Ref } from "react";

import { cn } from "./cn.js";
import { controlClass, FieldFrame, fieldButton, FieldShell, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { MinusIcon, PlusIcon } from "./icons.js";
import { useStrings, useTheme } from "./theme-provider.js";

export interface NumberFieldProps extends FieldShellProps {
  size?: FieldSize;
  variant?: FieldVariant;
  /** Inside the frame, before the number. */
  prefix?: ReactNode;
  /** Inside the frame, after the number (a unit). `currency` sets "đ". */
  suffix?: ReactNode;
  /** `null` = empty. */
  value?: number | null;
  defaultValue?: number | null;
  /** On every valid edit and every step. */
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Arrow keys and the steppers. */
  step?: number;
  /** Page Up / Page Down and Shift + arrows. Default `step × 10`. */
  largeStep?: number;
  /** Most fraction digits shown and kept. */
  decimals?: number;
  /** Vietnamese đồng: suffix "đ", no fraction digits. */
  currency?: boolean;
  /** Show the − / + buttons. */
  stepper?: boolean;
  incrementLabel?: string;
  decrementLabel?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  placeholder?: string;
  id?: string;
  ref?: Ref<HTMLInputElement>;
  /** Layout only. */
  className?: string;
}

/** The `Intl` locale for the theme's language: `vi` groups as 1.000.000 with a decimal comma. */
const intlLocale = { vi: "vi-VN", en: "en-US" } as const;

/**
 * A number input with − / + steppers, bounds and locale formatting (1.000.000 and 2,5 in Vietnamese). Base UI
 * `NumberField`. Spec: docs/components/number-field.md.
 */
export function NumberField({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  variant = "outlined",
  prefix,
  suffix,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep,
  decimals = 0,
  currency = false,
  stepper = true,
  incrementLabel,
  decrementLabel,
  disabled = false,
  readOnly = false,
  required,
  name,
  placeholder,
  id,
  ref,
  className,
}: NumberFieldProps) {
  const s = useStrings();
  const { locale } = useTheme();
  const fraction = currency ? 0 : decimals;
  const unit = suffix ?? (currency ? "đ" : undefined);
  const live = !disabled && !readOnly;

  const button = (kind: "inc" | "dec") => {
    const Part = kind === "inc" ? BaseNumberField.Increment : BaseNumberField.Decrement;
    return (
      <Part
        tabIndex={-1}
        aria-label={kind === "inc" ? (incrementLabel ?? s.increment) : (decrementLabel ?? s.decrement)}
        className={cn(fieldButton, "data-disabled:cursor-not-allowed data-disabled:opacity-45")}
      >
        {kind === "inc" ? <PlusIcon aria-hidden /> : <MinusIcon aria-hidden />}
      </Part>
    );
  };

  const before = stepper && live ? button("dec") : null;
  const after = stepper && live ? button("inc") : null;

  return (
    <FieldShell
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      disabled={disabled}
      name={name}
      className={className}
      srDescription={currency ? s.currencyUnit : undefined}
    >
      <BaseNumberField.Root
        id={id}
        value={value}
        defaultValue={defaultValue ?? undefined}
        onValueChange={onValueChange ? (v) => onValueChange(v) : undefined}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep ?? step * 10}
        format={{ maximumFractionDigits: fraction, minimumFractionDigits: 0 }}
        locale={intlLocale[locale]}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
        className="min-w-0"
      >
        <BaseNumberField.Group render={<div className="contents" />}>
          <FieldFrame
            size={size}
            variant={variant}
            invalid={!!error}
            disabled={disabled}
            readOnly={readOnly}
            prefix={
              before || prefix ? (
                <span className="flex items-center gap-2">
                  {before}
                  {prefix}
                </span>
              ) : undefined
            }
            suffix={
              unit || after ? (
                <span className="flex items-center gap-2">
                  {unit}
                  {after}
                </span>
              ) : undefined
            }
          >
            <BaseNumberField.Input
              ref={ref}
              placeholder={placeholder}
              inputMode={fraction > 0 ? "decimal" : "numeric"}
              className={cn(controlClass(), "tabular-nums")}
            />
          </FieldFrame>
        </BaseNumberField.Group>
      </BaseNumberField.Root>
    </FieldShell>
  );
}
