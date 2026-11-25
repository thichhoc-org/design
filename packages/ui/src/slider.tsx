"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useId, useState, type ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel, focusRingWithin, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { useTheme } from "./theme-provider.js";

/** One number, or a `[from, to]` pair for a range with two thumbs. */
export type SliderValue = number | readonly [number, number];

/** A tick on the track; `label` is written under it. */
export type SliderMark = number | { value: number; label?: ReactNode };

/** The value bubble over the thumb: while dragging or focused (`auto`), `always`, or `never`. */
export type SliderShowValue = "auto" | "always" | "never";

export type SliderOrientation = "horizontal" | "vertical";

export interface SliderProps<V extends SliderValue = SliderValue> {
  /** Visible above the track and the accessible name. */
  label: string;
  /** Keep the label as the accessible name only. */
  hideLabel?: boolean;
  value?: V;
  defaultValue?: V;
  /** While dragging and on every key step. */
  onValueChange?: (value: V) => void;
  /** On release / key up: save here. */
  onValueCommitted?: (value: V) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Page Up / Page Down (and Shift + arrows). Defaults to `step × 10`. */
  largeStep?: number;
  marks?: readonly SliderMark[];
  showValue?: SliderShowValue;
  /** Text of the bubble, the header value and `aria-valuetext`. Defaults to a number in the theme's locale. */
  format?: (value: number) => string;
  /** Vertical needs a height from the layout (default 160). */
  orientation?: SliderOrientation;
  /** Helper text under the slider; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short. Announced. */
  error?: string;
  disabled?: boolean;
  name?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

const toArray = (v: SliderValue): number[] => (typeof v === "number" ? [v] : [...v]);

/**
 * Pick a number, or a range, by dragging along a track. Keyboard: arrows step, Page Up / Page Down large-step, Home /
 * End go to the bounds. Spec: docs/components/slider.md.
 */
export function Slider<V extends SliderValue = SliderValue>({
  label,
  hideLabel = false,
  value,
  defaultValue,
  onValueChange,
  onValueCommitted,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  marks,
  showValue = "auto",
  format,
  orientation = "horizontal",
  hint,
  error,
  disabled = false,
  name,
  className,
}: SliderProps<V>) {
  const id = useId();
  const { strings, locale } = useTheme();
  const initial = (defaultValue ?? min) as SliderValue;
  const [own, setOwn] = useState<SliderValue>(initial);
  const current = (value ?? own) as SliderValue;
  const values = toArray(current);
  const range = values.length > 1;
  const vertical = orientation === "vertical";
  const invalid = !!error;

  const number = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 2 });
  const text = format ?? ((v: number) => number.format(v));
  const percent = (v: number) => ((v - min) / (max - min)) * 100;
  const marksList = (marks ?? []).map((m) => (typeof m === "number" ? { value: m, label: undefined } : m));
  const shape = (next: number | readonly number[]) =>
    (typeof next === "number" ? next : range ? [next[0], next[1]] : next[0]) as V;

  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex min-w-0 flex-col", vertical && "items-start", className)}>
      <div className={cn("mb-1.5 flex items-baseline justify-between gap-3", hideLabel && "sr-only")}>
        <span id={`${id}-label`} className={fieldLabel}>
          {label}
        </span>
        {/* The thumbs announce their own values; this is for the eye. */}
        <span aria-hidden className="text-small text-ink-faint tabular-nums">
          {values.map(text).join(" – ")}
        </span>
      </div>
      <BaseSlider.Root
        value={value === undefined ? undefined : range ? values : values[0]}
        defaultValue={value === undefined ? (range ? toArray(initial) : toArray(initial)[0]) : undefined}
        onValueChange={(next) => {
          const v = shape(next);
          if (value === undefined) setOwn(v);
          onValueChange?.(v);
        }}
        onValueCommitted={(next) => onValueCommitted?.(shape(next))}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep ?? step * 10}
        orientation={orientation}
        disabled={disabled}
        name={name}
        aria-labelledby={`${id}-label`}
        className={cn("group/slider", disabled && "opacity-45")}
      >
        <BaseSlider.Control
          className={cn(
            "relative flex touch-none items-center select-none",
            // the control is 44 across the track, so the thumb's hit area is 44 too
            vertical ? "h-40 w-hit justify-center" : "h-hit w-full",
            showValue === "always" && !vertical && "mt-7",
            disabled ? "cursor-not-allowed" : "cursor-pointer",
          )}
        >
          <BaseSlider.Track
            className={cn("relative rounded-pill bg-rule select-none", vertical ? "h-full w-1" : "h-1 w-full")}
          >
            <BaseSlider.Indicator
              className={cn("rounded-pill select-none", disabled ? "bg-rule-strong" : "bg-accent")}
            />
            {marksList.map((m) => (
              <span
                key={m.value}
                aria-hidden
                className={cn(
                  "absolute size-1 rounded-pill",
                  vertical ? "start-0 translate-y-1/2" : "top-0 -translate-x-1/2 rtl:translate-x-1/2",
                  // marks under the filled part of the track
                  !disabled && (range ? m.value >= values[0]! && m.value <= values[1]! : m.value <= values[0]!)
                    ? "bg-on-accent"
                    : "bg-rule-strong",
                )}
                // the mark's position is the data, not a design value
                style={vertical ? { bottom: `${percent(m.value)}%` } : { insetInlineStart: `${percent(m.value)}%` }}
              />
            ))}
            {values.map((v, i) => (
              <BaseSlider.Thumb
                key={i}
                index={i}
                aria-label={range ? `${label} — ${i === 0 ? strings.rangeStart : strings.rangeEnd}` : undefined}
                aria-describedby={describedBy}
                getAriaValueText={(_formatted, raw) => text(raw)}
                className={cn(
                  "group/thumb relative size-icon rounded-pill border-2 bg-paper-card shadow-1 select-none",
                  // an invisible 44 hit area around the 20 thumb
                  "before:absolute before:-inset-3 before:rounded-pill",
                  transitionColors,
                  disabled ? "border-rule-strong" : "border-accent hover:border-accent-strong data-dragging:border-accent-strong",
                  // the shared focus ring, on the thumb (the range input inside takes focus)
                  focusRingWithin,
                )}
              >
                {showValue !== "never" && (
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute rounded-sm bg-ink px-2 py-0.5 text-caption whitespace-nowrap text-paper tabular-nums",
                      vertical ? "start-full top-1/2 ms-3 -translate-y-1/2" : "bottom-full left-1/2 mb-2 -translate-x-1/2",
                      "transition-opacity duration-(--duration-fast) ease-standard",
                      showValue === "always"
                        ? "opacity-100"
                        : "opacity-0 group-hover/thumb:opacity-100 group-has-focus-visible/thumb:opacity-100 group-data-dragging/thumb:opacity-100",
                    )}
                  >
                    {text(v)}
                  </span>
                )}
              </BaseSlider.Thumb>
            ))}
          </BaseSlider.Track>
        </BaseSlider.Control>
        {marksList.some((m) => m.label !== undefined) && (
          <div aria-hidden className={cn("relative select-none", vertical ? "hidden" : "h-5")}>
            {marksList.map(
              (m) =>
                m.label !== undefined && (
                  <span
                    key={m.value}
                    className="absolute -translate-x-1/2 text-caption whitespace-nowrap text-ink-faint rtl:translate-x-1/2"
                    style={{ insetInlineStart: `${percent(m.value)}%` }}
                  >
                    {m.label}
                  </span>
                ),
            )}
          </div>
        )}
      </BaseSlider.Root>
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
