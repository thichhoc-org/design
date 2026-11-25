"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { ReactNode } from "react";

import { cn } from "./cn.js";
import { CircleCheckIcon, CircleXIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export type ProgressType = "line" | "circle" | "dashboard";
export type ProgressSize = "sm" | "md" | "lg";
/** Fill colour: `normal` accent · success · warning · danger. `success` / `danger` show a check / cross for the value. */
export type ProgressStatus = "normal" | "success" | "warning" | "danger";

export interface ProgressProps {
  /** 0…`max`. `null` or left out: indeterminate. */
  value?: number | null;
  max?: number;
  type?: ProgressType;
  /** line height 1 · 2 · 3 units; circle diameter 10 · 20 · 30 units. */
  size?: ProgressSize;
  status?: ProgressStatus;
  /** Line only: that many segments. */
  steps?: number;
  /** Accessible name; say what is progressing. Defaults to the locale's "Tiến độ". */
  label?: string;
  /** Show the value text (end of a line, centre of a circle). */
  showValue?: boolean;
  /** Replaces "45%", and is read as aria-valuetext ("3/5 bài"). */
  valueText?: string;
  /** Layout only. */
  className?: string;
}

const fills: Record<ProgressStatus, { bg: string; text: string }> = {
  normal: { bg: "bg-accent", text: "text-accent" },
  success: { bg: "bg-success", text: "text-success" },
  warning: { bg: "bg-warning", text: "text-warning" },
  danger: { bg: "bg-danger", text: "text-danger" },
};

const lineHeights: Record<ProgressSize, string> = { sm: "h-1", md: "h-2", lg: "h-3" };
const circleSizes: Record<ProgressSize, { box: string; text: string; icon: string }> = {
  sm: { box: "size-10", text: "text-caption", icon: "size-icon-sm" },
  md: { box: "size-20", text: "text-label", icon: "size-icon-lg" },
  lg: { box: "size-30", text: "text-title", icon: "size-10" },
};

/**
 * How far a task is: a line, a circle or a dashboard gauge; indeterminate without a value. Spec:
 * docs/components/progress.md.
 */
export function Progress({
  value = null,
  max = 100,
  type = "line",
  size = "md",
  status = "normal",
  steps,
  label,
  showValue = true,
  valueText,
  className,
}: ProgressProps) {
  const t = useStrings();
  const indeterminate = value === null;
  const ratio = indeterminate ? 0 : Math.min(1, Math.max(0, value / max));
  const text = valueText ?? `${Math.round(ratio * 100)}%`;
  const fill = fills[status];
  const mark = status === "success" || status === "danger";

  const root = (children: ReactNode, layout: string) => (
    <BaseProgress.Root
      value={value}
      max={max}
      aria-label={label ?? t.progress}
      getAriaValueText={valueText === undefined ? undefined : () => valueText}
      className={cn(layout, className)}
    >
      {children}
    </BaseProgress.Root>
  );

  if (type === "line") {
    const height = lineHeights[size];
    const track = steps && steps > 0 && !indeterminate ? (
      <div aria-hidden className="flex min-w-0 flex-1 gap-1">
        {Array.from({ length: steps }, (_, i) => (
          <span
            key={i}
            className={cn("flex-1 rounded-pill", height, i < Math.round(ratio * steps) ? fill.bg : "bg-rule")}
          />
        ))}
      </div>
    ) : (
      <div aria-hidden className={cn("relative min-w-0 flex-1 overflow-hidden rounded-pill bg-rule", height)}>
        <span
          className={cn(
            "absolute inset-y-0 start-0 rounded-pill",
            fill.bg,
            indeterminate
              ? "w-2/5 animate-th-progress"
              : "transition-[width] duration-(--duration-base) ease-standard",
          )}
          style={indeterminate ? undefined : { width: `${ratio * 100}%` }}
        />
      </div>
    );
    return root(
      <>
        {track}
        {showValue && !indeterminate && (
          <span
            aria-hidden
            className={cn("flex min-w-[4ch] shrink-0 justify-end text-ink-soft tabular-nums", size === "lg" ? "text-label" : "text-small")}
          >
            {mark && valueText === undefined ? (
              status === "success" ? (
                <CircleCheckIcon className="size-icon-sm text-success" />
              ) : (
                <CircleXIcon className="size-icon-sm text-danger" />
              )
            ) : (
              text
            )}
          </span>
        )}
      </>,
      "flex w-full min-w-0 items-center gap-3 font-body",
    );
  }

  // circle and dashboard: a 100-unit viewBox, radius 45, stroke 10, path lengths normalised to 100.
  const dashboard = type === "dashboard";
  const arc = dashboard ? 75 : 100;
  const rotate = dashboard ? "rotate(135 50 50)" : "rotate(-90 50 50)";
  const s = circleSizes[size];
  return root(
    <>
      <svg aria-hidden viewBox="0 0 100 100" className="size-full">
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${arc} 100`}
          transform={rotate}
          className="stroke-rule"
        />
        <g className={cn("origin-center", indeterminate && "animate-th-spin")}>
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${indeterminate ? 25 : ratio * arc} 100`}
            transform={rotate}
            className={cn("stroke-current transition-[stroke-dasharray] duration-(--duration-base) ease-standard", fill.text)}
            opacity={!indeterminate && ratio === 0 ? 0 : undefined}
          />
        </g>
      </svg>
      {showValue && !indeterminate && (
        <span aria-hidden className={cn("absolute inset-0 grid place-items-center text-ink tabular-nums", s.text)}>
          {mark && valueText === undefined ? (
            status === "success" ? (
              <CircleCheckIcon className={cn(s.icon, "text-success")} />
            ) : (
              <CircleXIcon className={cn(s.icon, "text-danger")} />
            )
          ) : (
            text
          )}
        </span>
      )}
    </>,
    cn("relative inline-grid shrink-0 font-body", s.box),
  );
}
