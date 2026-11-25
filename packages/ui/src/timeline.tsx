import type { Key, ReactNode } from "react";

import { cn } from "./cn.js";
import { Spinner } from "./spinner.js";
import { useStrings } from "./theme-provider.js";

export type TimelineTone = "neutral" | "accent" | "success" | "warning" | "danger";

/** `start`: dots on the start edge. `alternate`: a centred rail with items on alternating sides (from `sm`). */
export type TimelineMode = "start" | "alternate";

export interface TimelineItem {
  key?: Key;
  /** Body semibold ink. */
  title?: ReactNode;
  /** Small ink-soft. */
  content?: ReactNode;
  /** Small ink-faint, above the title. */
  time?: ReactNode;
  /** Colour of the dot. Decorative: say the outcome in words too. */
  tone?: TimelineTone;
  /** A custom dot: an icon, drawn small in the tone colour. */
  dot?: ReactNode;
}

export interface TimelineProps {
  items: readonly TimelineItem[];
  mode?: TimelineMode;
  /** A last item with a spinner: `true` → "Đang tiếp diễn", or your own text. */
  pending?: boolean | ReactNode;
  /** Accessible name of the list. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const dotTones: Record<TimelineTone, string> = {
  neutral: "border-rule-strong text-rule-strong",
  accent: "border-accent text-accent",
  success: "border-success text-success",
  warning: "border-warning text-warning",
  danger: "border-danger text-danger",
};

/** Events in order, on a rail: activity logs, histories. Spec: docs/components/timeline.md. */
export function Timeline({ items, mode = "start", pending = false, label, className }: TimelineProps) {
  const t = useStrings();
  const alternate = mode === "alternate";
  const hasPending = pending !== false && pending !== null && pending !== undefined;
  const rows: (TimelineItem & { pending?: boolean })[] = hasPending
    ? [...items, { key: "__pending", title: pending === true ? t.pending : pending, pending: true }]
    : [...items];

  return (
    <ol aria-label={label} className={cn("m-0 flex min-w-0 list-none flex-col p-0", className)}>
      {rows.map((item, i) => {
        const last = i === rows.length - 1;
        const nextPending = rows[i + 1]?.pending === true;
        const odd = i % 2 === 1;
        const tone = dotTones[item.tone ?? "accent"];
        // the dot box is one line of the item's first text, so the dot sits centred on that line
        const firstLine = item.time !== undefined && !item.pending ? "text-small" : "text-body";
        return (
          <li
            key={item.key ?? i}
            role={item.pending ? "status" : undefined}
            className={cn(
              "grid grid-cols-[var(--spacing-icon)_minmax(0,1fr)] gap-x-3",
              alternate && "sm:grid-cols-[minmax(0,1fr)_var(--spacing-icon)_minmax(0,1fr)]",
            )}
          >
            <div
              aria-hidden
              className={cn("col-start-1 row-start-1 flex flex-col items-center", alternate && "sm:col-start-2")}
            >
              <span className={cn("flex h-[1lh] items-center", firstLine)}>
                {item.pending ? (
                  <Spinner size="sm" label={null} className="text-accent" />
                ) : item.dot !== undefined ? (
                  <span className={cn("grid size-icon place-items-center rounded-pill bg-paper [&_svg]:size-icon-sm", tone)}>
                    {item.dot}
                  </span>
                ) : (
                  <span className={cn("block size-3 rounded-pill border-2 bg-paper", tone)} />
                )}
              </span>
              {!last && <span className={cn("w-0 flex-1 border-s-2 border-rule", nextPending && "border-dashed")} />}
            </div>
            <div
              className={cn(
                "col-start-2 row-start-1 flex min-w-0 flex-col",
                !last && "pb-6",
                alternate && (odd ? "sm:col-start-1 sm:text-end" : "sm:col-start-3"),
              )}
            >
              {item.time !== undefined && !item.pending && <span className="text-small text-ink-faint">{item.time}</span>}
              {item.title !== undefined && (
                <span className={cn("text-body", item.pending ? "text-ink-soft" : "font-semibold text-ink")}>{item.title}</span>
              )}
              {item.content !== undefined && <div className="text-small text-ink-soft">{item.content}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
