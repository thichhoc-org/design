"use client";

import type { ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, CloseIcon } from "./icons.js";
import type { Strings } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type StepStatus = "wait" | "process" | "finish" | "error";
export type StepsOrientation = "horizontal" | "vertical";
/** `number`: numbered circles · `dot`: progress dots. */
export type StepsVariant = "number" | "dot";

export interface StepItem {
  title: string;
  description?: ReactNode;
  /** Overrides the status derived from `current`. */
  status?: StepStatus;
  /** Replaces the number in the marker. */
  icon?: ReactNode;
  /** Not clickable even with `onChange`. */
  disabled?: boolean;
}

export interface StepsProps {
  items: readonly StepItem[];
  /** Index of the current step. Earlier steps are finished, later ones waiting. */
  current?: number;
  /** Status of the current step. */
  status?: StepStatus;
  /** Horizontal becomes vertical below `sm`. */
  orientation?: StepsOrientation;
  variant?: StepsVariant;
  /** Given → every step that is not disabled is a button. */
  onChange?: (index: number) => void;
  /** Accessible name of the list. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const statusText = (s: Strings): Record<StepStatus, string> => ({
  wait: s.stepWait,
  process: s.stepProcess,
  finish: s.stepFinish,
  error: s.stepError,
});

const markerTone: Record<StepStatus, string> = {
  wait: "border border-rule-strong text-ink-soft",
  process: "bg-accent text-on-accent",
  finish: "bg-accent-soft text-accent",
  error: "bg-danger-soft text-danger",
};

const dotTone: Record<StepStatus, string> = {
  wait: "bg-ink-faint",
  process: "bg-accent ring-4 ring-accent-soft",
  finish: "bg-accent",
  error: "bg-danger ring-4 ring-danger-soft",
};

const titleTone: Record<StepStatus, string> = {
  wait: "text-ink-soft",
  process: "text-ink",
  finish: "text-ink",
  error: "text-danger",
};

/**
 * The stages of a task and where the user is in it. Horizontal from `sm`, vertical below it (or always with
 * `orientation="vertical"`). Spec: docs/components/steps.md.
 */
export function Steps({
  items,
  current = 0,
  status = "process",
  orientation = "horizontal",
  variant = "number",
  onChange,
  label,
  className,
}: StepsProps) {
  const strings = useStrings();
  const texts = statusText(strings);
  const horizontal = orientation === "horizontal";
  const dot = variant === "dot";
  // the horizontal layout only applies from sm; below it every Steps is vertical (literal classes: Tailwind scans them)

  return (
    <ol aria-label={label} className={cn("flex min-w-0 flex-col", horizontal && "sm:flex-row sm:gap-3", className)}>
      {items.map((item, i) => {
        const st: StepStatus = item.status ?? (i < current ? "finish" : i === current ? status : "wait");
        const last = i === items.length - 1;
        const clickable = onChange !== undefined && !item.disabled;
        const marker = dot ? (
          <span aria-hidden className="grid size-8 shrink-0 place-items-center">
            <span className={cn("size-2 rounded-pill", dotTone[st])} />
          </span>
        ) : (
          <span
            aria-hidden
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-pill text-label tabular-nums [&_svg]:size-icon-sm",
              markerTone[st],
            )}
          >
            {item.icon ?? (st === "finish" ? <CheckIcon /> : st === "error" ? <CloseIcon /> : i + 1)}
          </span>
        );
        const text = (
          <span className="flex min-w-0 flex-col pt-1.5">
            <span className={cn("text-label", titleTone[st], horizontal && "sm:truncate")}>{item.title}</span>
            {item.description && <span className="text-small text-ink-soft">{item.description}</span>}
            <span className="sr-only">, {texts[st]}</span>
          </span>
        );
        const content = clickable ? (
          <button
            type="button"
            onClick={() => onChange(i)}
            className={cn(
              "-m-1 flex min-h-hit min-w-0 cursor-pointer gap-3 rounded-md p-1 text-start hover:bg-paper-shade",
              transitionColors,
              focusRing,
            )}
          >
            {marker}
            {text}
          </button>
        ) : (
          <div className="flex min-w-0 gap-3">
            {marker}
            {text}
          </div>
        );
        // connector: under the marker (vertical) or after the step (horizontal); accent after a finished step
        const line = st === "finish" ? "bg-accent" : "bg-rule";
        return (
          <li
            key={i}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "relative flex min-w-0 pb-6 last:pb-0",
              horizontal && "sm:flex-1 sm:items-start sm:pb-0 sm:last:flex-none",
            )}
          >
            {content}
            {!last && (
              <span
                aria-hidden
                className={cn(
                  "absolute start-4 top-10 bottom-1 -translate-x-1/2 rtl:translate-x-1/2",
                  st === "finish" ? "w-0.5" : "w-px",
                  line,
                  horizontal &&
                    "sm:static sm:mt-4 sm:ms-3 sm:h-px sm:w-auto sm:min-w-6 sm:flex-1 sm:translate-x-0 rtl:sm:translate-x-0",
                  horizontal && st === "finish" && "sm:h-0.5",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
