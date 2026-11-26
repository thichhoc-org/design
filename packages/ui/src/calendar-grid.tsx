"use client";

/*
 * The shared calendar grid of DatePicker, DateRangePicker and Calendar: a Monday-first day grid with keyboard moves
 * (arrows, PageUp / PageDown, Shift for a year, Home / End), and the month / quarter / year grids. Not exported: the
 * pickers and Calendar compose it with their own headers. Spec: docs/components/date-picker.md, calendar.md.
 */
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import {
  addDays,
  addMonths,
  compareDays,
  dateLabel,
  isoWeek,
  sameDay,
  startOfMonth,
  startOfWeek,
  toIsoDate,
  today as todayDate,
  weekdayIndex,
} from "./dates.js";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

/** Where a day sits in a picked range (or week). */
export type RangePart = "single" | "start" | "middle" | "end" | null;

/** The 42 days (6 weeks) shown for `month`, starting on a Monday. */
export function monthDays(month: Date): Date[] {
  const first = startOfWeek(startOfMonth(month));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

/** Keyboard moves of the day grid: the new focused date, or null for a key the grid does not handle. */
export function moveDate(date: Date, e: Pick<KeyboardEvent, "key" | "shiftKey">): Date | null {
  switch (e.key) {
    case "ArrowLeft":
      return addDays(date, -1);
    case "ArrowRight":
      return addDays(date, 1);
    case "ArrowUp":
      return addDays(date, -7);
    case "ArrowDown":
      return addDays(date, 7);
    case "PageUp":
      return addMonths(date, e.shiftKey ? -12 : -1);
    case "PageDown":
      return addMonths(date, e.shiftKey ? 12 : 1);
    case "Home":
      return startOfWeek(date);
    case "End":
      return addDays(startOfWeek(date), 6);
    default:
      return null;
  }
}

interface DayGridProps {
  /** Any day of the month shown. */
  month: Date;
  /** The day with the roving tab stop. */
  focused: Date;
  /** The keyboard moved the focus; the parent also moves `month` when it leaves the month. */
  onFocusedChange: (date: Date) => void;
  onPick: (date: Date) => void;
  rangePart: (date: Date) => RangePart;
  isDisabled?: (date: Date) => boolean;
  /** Hovering previews a day (the second end of a range, a week). */
  onHover?: (date: Date | null) => void;
  weekNumbers?: boolean;
  /** Hovering a day shades its whole week (the week picker). */
  weekMode?: boolean;
  /** Names the grid (the header title). */
  label: string;
  /** compact: the picker popup; full: Calendar's cells with content. */
  variant?: "compact" | "full";
  /** Full cells: content under the day number. */
  renderCell?: (date: Date) => ReactNode;
  /** Appended to a day's accessible name (its event count). */
  describeDay?: (date: Date) => string | undefined;
  /** Take focus on mount (a popup that just opened). */
  autoFocus?: boolean;
  className?: string;
}

/** The Monday-first day grid, `role="grid"`, one roving tab stop. */
export function DayGrid({
  month,
  focused,
  onFocusedChange,
  onPick,
  rangePart,
  isDisabled,
  onHover,
  weekNumbers = false,
  weekMode = false,
  label,
  variant = "compact",
  renderCell,
  describeDay,
  autoFocus = false,
  className,
}: DayGridProps) {
  const s = useStrings();
  const ref = useRef<HTMLDivElement>(null);
  const moved = useRef(autoFocus);
  const days = monthDays(month);
  const now = todayDate();
  const full = variant === "full";
  const visibleFocus = days.some((d) => sameDay(d, focused)) ? focused : startOfMonth(month);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    ref.current?.querySelector<HTMLElement>(`[data-date="${toIsoDate(visibleFocus)}"]`)?.focus();
  });

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const next = moveDate(visibleFocus, e);
    if (!next) return;
    e.preventDefault();
    moved.current = true;
    onFocusedChange(next);
  }

  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const cols = weekNumbers ? "grid-cols-[auto_repeat(7,minmax(0,1fr))]" : "grid-cols-7";

  return (
    <div
      ref={ref}
      role="grid"
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseLeave={() => onHover?.(null)}
      className={cn("grid", cols, full && "overflow-hidden rounded-lg border border-rule", className)}
    >
      <div role="row" className="contents">
        {weekNumbers && (
          <span role="columnheader" aria-label={s.weekNumber} className="grid h-8 place-items-center px-1 text-caption text-ink-faint">
            {s.weekNumber}
          </span>
        )}
        {s.weekdayShort.map((d, i) => (
          <span
            key={d}
            role="columnheader"
            aria-label={s.weekdayNames[i]}
            className={cn("grid h-8 place-items-center text-small text-ink-faint", full && "border-b border-rule bg-paper-shade")}
          >
            {d}
          </span>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={toIsoDate(week[0]!)} role="row" className="group/week contents">
          {weekNumbers && (
            <span role="rowheader" className="grid place-items-center px-1 text-caption text-ink-faint tabular-nums">
              {isoWeek(week[0]!).week}
            </span>
          )}
          {week.map((d) => {
            const part = rangePart(d);
            const outside = d.getMonth() !== month.getMonth();
            const disabled = isDisabled?.(d) ?? false;
            const isToday = sameDay(d, now);
            const tabStop = sameDay(d, visibleFocus);
            const extra = describeDay?.(d);
            const name = extra ? `${dateLabel(d, s)}, ${extra}` : dateLabel(d, s);
            const ends = part === "single" || part === "start" || part === "end";
            const button = (
              <button
                type="button"
                data-date={toIsoDate(d)}
                tabIndex={tabStop ? 0 : -1}
                aria-label={name}
                aria-current={isToday ? "date" : undefined}
                aria-disabled={disabled || undefined}
                onClick={() => {
                  if (!disabled) onPick(d);
                }}
                onMouseEnter={() => onHover?.(d)}
                onFocus={() => {
                  if (!tabStop) onFocusedChange(d);
                }}
                className={cn(
                  "relative cursor-pointer select-none tabular-nums",
                  transitionColors,
                  focusRingInset,
                  full
                    ? "grid size-8 place-items-center rounded-full text-small"
                    : "grid h-hit w-full place-items-center rounded-md text-body",
                  ends
                    ? "bg-accent font-semibold text-on-accent"
                    : part === "middle"
                      ? "text-ink hover:bg-accent-soft"
                      : cn(outside ? "text-ink-faint" : "text-ink", "hover:bg-paper-shade", weekMode && "group-hover/week:bg-paper-shade"),
                  isToday && !ends && (full ? "bg-accent text-on-accent font-semibold hover:bg-accent" : "inset-ring inset-ring-accent"),
                  disabled && "cursor-not-allowed line-through opacity-45 hover:bg-transparent",
                )}
              >
                {d.getDate()}
              </button>
            );
            const band =
              part === "middle"
                ? "bg-accent-soft"
                : part === "start"
                  ? "rounded-s-md bg-accent-soft"
                  : part === "end"
                    ? "rounded-e-md bg-accent-soft"
                    : undefined;
            return (
              <div
                key={toIsoDate(d)}
                role="gridcell"
                aria-selected={part ? true : undefined}
                className={cn(
                  full
                    ? cn(
                        "flex min-h-24 min-w-0 flex-col items-start gap-1 border-t border-s border-rule p-1",
                        weekdayIndex(d) === 0 && "border-s-0",
                        outside ? "bg-paper" : "bg-paper-card",
                        part && "bg-accent-soft",
                      )
                    : cn("py-0.5", band),
                )}
              >
                {button}
                {full && renderCell?.(d)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export interface UnitItem {
  date: Date;
  /** Shown text ("Th11", "Q4", "2026"). */
  label: string;
  /** Accessible name ("Tháng 11, 2026"). */
  name: string;
  disabled?: boolean;
}

interface UnitGridProps {
  items: UnitItem[];
  columns: number;
  label: string;
  isSelected: (date: Date) => boolean;
  /** The unit holding today (ringed in accent). */
  isCurrent?: (date: Date) => boolean;
  focused: number;
  onFocusedChange: (index: number) => void;
  onPick: (date: Date) => void;
  /** Extra line under each label (Calendar's event counts). */
  renderExtra?: (date: Date) => ReactNode;
  autoFocus?: boolean;
  className?: string;
}

/** A grid of months, quarters or years with arrow-key moves. */
export function UnitGrid({
  items,
  columns,
  label,
  isSelected,
  isCurrent,
  focused,
  onFocusedChange,
  onPick,
  renderExtra,
  autoFocus = false,
  className,
}: UnitGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const moved = useRef(autoFocus);
  const at = Math.min(Math.max(focused, 0), items.length - 1);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    ref.current?.querySelector<HTMLElement>(`[data-index="${at}"]`)?.focus();
  });

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
    let next: number | undefined = step[e.key] !== undefined ? at + step[e.key]! : undefined;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    moved.current = true;
    onFocusedChange(Math.min(Math.max(next, 0), items.length - 1));
  }

  const rows = Array.from({ length: Math.ceil(items.length / columns) }, (_, r) => items.slice(r * columns, r * columns + columns));
  return (
    <div
      ref={ref}
      role="grid"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("grid gap-1", className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {rows.map((row, r) => (
        <div key={r} role="row" className="contents">
          {row.map((item, c) => {
            const i = r * columns + c;
            const selected = isSelected(item.date);
            const current = isCurrent?.(item.date) ?? false;
            return (
              <div key={i} role="gridcell" aria-selected={selected || undefined}>
                <button
                  type="button"
                  data-index={i}
                  tabIndex={i === at ? 0 : -1}
                  aria-label={item.name}
                  aria-disabled={item.disabled || undefined}
                  onClick={() => {
                    if (!item.disabled) onPick(item.date);
                  }}
                  onFocus={() => {
                    if (i !== at) onFocusedChange(i);
                  }}
                  className={cn(
                    "flex min-h-hit w-full cursor-pointer flex-col items-center justify-center rounded-md px-2 py-1 text-body",
                    transitionColors,
                    focusRingInset,
                    selected ? "bg-accent font-semibold text-on-accent" : cn("text-ink hover:bg-paper-shade", current && "inset-ring inset-ring-accent"),
                    item.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
                  )}
                >
                  {item.label}
                  {renderExtra?.(item.date)}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Previous / next arrows of a calendar header (icon buttons, 44 hit area). */
export function HeaderArrow({ direction, label, onClick, disabled }: { direction: "previous" | "next"; label: string; onClick: () => void; disabled?: boolean }) {
  const Icon = direction === "previous" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-hit shrink-0 cursor-pointer place-items-center rounded-md text-ink-soft hover:bg-paper-shade hover:text-ink",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent",
        transitionColors,
        focusRingInset,
      )}
    >
      <Icon aria-hidden className="size-icon" />
    </button>
  );
}

/** Whether `date` lies outside `[min, max]` (by day). */
export function outOfBounds(date: Date, min?: Date, max?: Date): boolean {
  return (!!min && compareDays(date, min) < 0) || (!!max && compareDays(date, max) > 0);
}
