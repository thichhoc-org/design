"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel, focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { StarIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useTheme } from "./theme-provider.js";

/** Star size: `sm` = icon (20), `md` = icon-lg (24), `lg` = 32 (8 space units). */
export type RatingSize = "sm" | "md" | "lg";

export interface RatingProps {
  /** Visible above the stars and the accessible name. */
  label: string;
  /** Keep the label as the accessible name only. */
  hideLabel?: boolean;
  /** 0 = not rated. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Number of stars. */
  max?: number;
  /** Half steps: the left half of a star (right half in RTL) picks `n − 0.5`. */
  allowHalf?: boolean;
  /** One word per whole star ("Tệ", "Tạm", "Được", "Tốt", "Tuyệt"), shown after the stars and announced. */
  labels?: readonly string[];
  size?: RatingSize;
  /** Display only: no focus, no hover. Announced as an image with the value. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Helper text under the stars; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short. Announced. */
  error?: string;
  /** Submits the value in a hidden input under this name. */
  name?: string;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

const starSize: Record<RatingSize, string> = {
  sm: "size-icon",
  md: "size-icon-lg",
  lg: "size-8",
};

/** Each star's box: at least 32 wide, the row 44 tall, so a finger lands on the intended star. */
const cellSize: Record<RatingSize, string> = {
  sm: "w-8",
  md: "w-8",
  lg: "w-10",
};

/**
 * Stars for a score: input (rate a lesson) or display (a course's average). Keyboard: ← → ↑ ↓ step by 1 (or 0.5 with
 * `allowHalf`), Home = 0, End = `max`. Spec: docs/components/rating.md.
 */
export function Rating({
  label,
  hideLabel = false,
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  labels,
  size = "md",
  readOnly = false,
  disabled = false,
  hint,
  error,
  name,
  className,
}: RatingProps) {
  const id = useId();
  const { strings, locale } = useTheme();
  const [own, setOwn] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const current = value ?? own;
  const interactive = !readOnly && !disabled;
  const step = allowHalf ? 0.5 : 1;
  const shown = interactive && hover !== null ? hover : current;
  const invalid = !!error;

  const set = (next: number) => {
    const v = Math.min(max, Math.max(0, Math.round(next / step) * step));
    if (v === current) return;
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  const number = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 });
  const word = (v: number) => (v > 0 ? labels?.[Math.ceil(v) - 1] : undefined);
  const valueText = (v: number) => {
    const base = formatString(strings.ratingValue, { value: number.format(v), max: number.format(max) });
    const w = word(v);
    return w ? `${base}, ${w}` : base;
  };

  // The value under the pointer: whole stars, or halves.
  const valueAt = (e: MouseEvent<HTMLElement>, star: number) => {
    if (!allowHalf) return star;
    const box = e.currentTarget.getBoundingClientRect();
    const rtl = row.current ? getComputedStyle(row.current).direction === "rtl" : false;
    const x = e.clientX - box.left;
    const firstHalf = rtl ? x > box.width / 2 : x < box.width / 2;
    return firstHalf ? star - 0.5 : star;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const keys: Record<string, number | undefined> = {
      ArrowRight: rtl ? current - step : current + step,
      ArrowLeft: rtl ? current + step : current - step,
      ArrowUp: current + step,
      ArrowDown: current - step,
      Home: 0,
      End: max,
    };
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };

  const stars = Array.from({ length: max }, (_, i) => {
    const star = i + 1;
    const fillPart = Math.min(1, Math.max(0, shown - i)); // 0, 0.5 or 1
    return (
      <span
        key={star}
        aria-hidden
        onPointerMove={interactive ? (e) => setHover(valueAt(e, star)) : undefined}
        onClick={
          interactive
            ? (e) => {
                const v = valueAt(e, star);
                // tapping the current value again clears it
                set(v === current ? 0 : v);
              }
            : undefined
        }
        className={cn("relative grid h-hit shrink-0 place-items-center", cellSize[size], interactive && "cursor-pointer")}
      >
        <span className={cn("relative block", starSize[size])}>
          {/* the empty star: outline only */}
          <StarIcon className={cn("absolute inset-0 size-full text-rule-strong", transitionColors)} strokeWidth={1.75} />
          {fillPart > 0 && (
            <span
              className="absolute inset-y-0 start-0 overflow-hidden"
              // the filled part's width is the data (a half star), not a design value
              style={{ width: `${fillPart * 100}%` }}
            >
              <StarIcon
                className={cn("block fill-pollen text-warning", starSize[size])}
                strokeWidth={1.75}
              />
            </span>
          )}
        </span>
      </span>
    );
  });

  const shownWord = word(shown);
  const a11y = readOnly
    ? { role: "img", "aria-label": `${label}: ${valueText(current)}` }
    : {
        role: "slider",
        tabIndex: disabled ? -1 : 0,
        "aria-labelledby": `${id}-label`,
        "aria-valuemin": 0,
        "aria-valuemax": max,
        "aria-valuenow": current,
        "aria-valuetext": valueText(current),
        "aria-disabled": disabled || undefined,
        "aria-invalid": invalid || undefined,
        "aria-describedby": invalid ? `${id}-error` : hint ? `${id}-hint` : undefined,
        onKeyDown: interactive ? onKeyDown : undefined,
      };

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, "mb-1.5", hideLabel && "sr-only")}>
        {label}
      </span>
      <div className={cn("flex min-w-0 items-center gap-2", disabled && "opacity-45")}>
        <div
          ref={row}
          {...a11y}
          onPointerLeave={interactive ? () => setHover(null) : undefined}
          className={cn(
            "inline-flex min-h-hit items-center rounded-sm",
            interactive ? focusRing : "outline-none",
            disabled && "cursor-not-allowed",
          )}
        >
          {stars}
        </div>
        {shownWord && (
          <span aria-hidden className="text-small text-ink-soft">
            {shownWord}
          </span>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} />}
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
