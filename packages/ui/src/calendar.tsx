"use client";

import { useState, type ReactNode } from "react";

import { DayGrid, HeaderArrow, outOfBounds, UnitGrid, type UnitItem } from "./calendar-grid.js";
import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { addMonths, dateLabel, monthYearLabel, sameDay, startOfMonth, toIsoDate, today } from "./dates.js";
import { SegmentedControl } from "./segmented-control.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type CalendarView = "month" | "year";

export type CalendarEventTone = "neutral" | "accent" | "success" | "warning" | "danger";

/** One event in a day cell. */
export interface CalendarEvent {
  id: string;
  /** The day it falls on (the time of day is ignored). */
  date: Date;
  title: string;
  tone?: CalendarEventTone;
}

export interface CalendarProps {
  /** Accessible name of the grid; the header title by default. */
  label?: string;
  events?: readonly CalendarEvent[];
  /** The picked day. */
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date) => void;
  /** Any day of the month shown. */
  month?: Date;
  defaultMonth?: Date;
  /** Arrows, "today" and a year tile. Fetch that month's events here. */
  onMonthChange?: (month: Date) => void;
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** Titles per cell before "+n nữa". */
  maxEvents?: number;
  /** Events become buttons. */
  onEventClick?: (event: CalendarEvent) => void;
  /** Extra content at the end of a day cell. */
  renderCell?: (date: Date) => ReactNode;
  isDateDisabled?: (date: Date) => boolean;
  min?: Date;
  max?: Date;
  /** Layout only. */
  className?: string;
}

/** Soft fill + ink text per tone, as soft Badges. */
const toneClass: Record<CalendarEventTone, string> = {
  neutral: "bg-paper-shade text-ink",
  accent: "bg-accent-soft text-ink",
  success: "bg-success-soft text-ink",
  warning: "bg-warning-soft text-ink",
  danger: "bg-danger-soft text-ink",
};

const dotClass: Record<CalendarEventTone, string> = {
  neutral: "bg-ink-faint",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/**
 * A month (or a year) of days with events in the cells: class schedules, exam dates. Display, not a field — to pick
 * a date use DatePicker. Below `sm` (by container width) cells show dots and the picked day's events list under the
 * grid. Spec: docs/components/calendar.md.
 */
export function Calendar({
  label,
  events = [],
  value,
  defaultValue = null,
  onValueChange,
  month,
  defaultMonth,
  onMonthChange,
  view,
  defaultView = "month",
  onViewChange,
  maxEvents = 3,
  onEventClick,
  renderCell,
  isDateDisabled,
  min,
  max,
  className,
}: CalendarProps) {
  const s = useStrings();
  const [innerValue, setInnerValue] = useState(defaultValue);
  const picked = value === undefined ? innerValue : value;
  const [innerMonth, setInnerMonth] = useState(() => startOfMonth(defaultMonth ?? picked ?? today()));
  const shownMonth = startOfMonth(month ?? innerMonth);
  const [innerView, setInnerView] = useState(defaultView);
  const shownView = view ?? innerView;
  const [focused, setFocused] = useState<Date>(picked ?? today());
  const [unitFocus, setUnitFocus] = useState(shownMonth.getMonth());

  const byDay = new Map<string, CalendarEvent[]>();
  for (const e of events) {
    const k = toIsoDate(e.date);
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }
  const eventsOn = (d: Date) => byDay.get(toIsoDate(d)) ?? [];
  const countLabel = (n: number) => formatString(s.eventCount, { count: n });

  function goMonth(m: Date) {
    const first = startOfMonth(m);
    if (month === undefined) setInnerMonth(first);
    onMonthChange?.(first);
  }
  function goView(v: CalendarView) {
    if (view === undefined) setInnerView(v);
    onViewChange?.(v);
  }
  function pick(d: Date) {
    if (value === undefined) setInnerValue(d);
    setFocused(d);
    onValueChange?.(d);
    if (d.getMonth() !== shownMonth.getMonth() || d.getFullYear() !== shownMonth.getFullYear()) goMonth(d);
  }

  const disabled = (d: Date) => outOfBounds(d, min, max) || (isDateDisabled?.(d) ?? false);
  const title = shownView === "month" ? monthYearLabel(shownMonth, s) : String(shownMonth.getFullYear());
  const stepBy = shownView === "month" ? 1 : 12;
  const pickedEvents = picked ? eventsOn(picked) : [];

  const eventPill = (e: CalendarEvent) => {
    const cls = cn("block w-full truncate rounded-sm px-1.5 py-0.5 text-start text-caption", toneClass[e.tone ?? "accent"]);
    return onEventClick ? (
      // Pointer shortcut; keyboard users reach the same event from the day's list below the grid.
      <button key={e.id} type="button" tabIndex={-1} onClick={() => onEventClick(e)} className={cn(cls, "cursor-pointer hover:underline")}>
        {e.title}
      </button>
    ) : (
      <span key={e.id} className={cls}>
        {e.title}
      </span>
    );
  };

  const cell = (d: Date) => {
    const list = eventsOn(d);
    return (
      <>
        {list.length > 0 && (
          <span aria-hidden className="flex gap-1 @lg/calendar:hidden">
            {list.slice(0, 3).map((e) => (
              <span key={e.id} className={cn("size-1.5 rounded-full", dotClass[e.tone ?? "accent"])} />
            ))}
          </span>
        )}
        {list.length > 0 && (
          <span aria-hidden={!onEventClick} className="hidden w-full min-w-0 flex-col gap-0.5 @lg/calendar:flex">
            {list.slice(0, maxEvents).map(eventPill)}
            {list.length > maxEvents && (
              <span className="px-1.5 text-caption text-ink-soft">{formatString(s.moreEvents, { count: list.length - maxEvents })}</span>
            )}
          </span>
        )}
        {renderCell?.(d)}
      </>
    );
  };

  const months: UnitItem[] = Array.from({ length: 12 }, (_, m) => {
    const d = new Date(shownMonth.getFullYear(), m, 1);
    return { date: d, label: s.monthNames[m]!, name: monthYearLabel(d, s) };
  });
  const monthCount = (d: Date) => events.filter((e) => e.date.getFullYear() === d.getFullYear() && e.date.getMonth() === d.getMonth()).length;

  return (
    <div className={cn("@container/calendar flex min-w-0 flex-col gap-3 font-body text-ink", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <HeaderArrow
          direction="previous"
          label={shownView === "month" ? s.previousMonth : s.previousYear}
          onClick={() => goMonth(addMonths(shownMonth, -stepBy))}
        />
        <h2 aria-live="polite" className="min-w-0 text-h3 font-display text-ink">
          {title}
        </h2>
        <HeaderArrow direction="next" label={shownView === "month" ? s.nextMonth : s.nextYear} onClick={() => goMonth(addMonths(shownMonth, stepBy))} />
        <button
          type="button"
          onClick={() => {
            const t = today();
            setFocused(t);
            goMonth(t);
            if (shownView !== "month") goView("month");
          }}
          className={cn(
            "min-h-hit cursor-pointer rounded-md border border-rule-strong px-3 text-label text-ink hover:bg-paper-shade",
            transitionColors,
            focusRing,
          )}
        >
          {s.today}
        </button>
        <SegmentedControl
          className="ms-auto"
          size="sm"
          label={label ?? title}
          value={shownView}
          onValueChange={(v) => goView(v as CalendarView)}
          options={[
            { value: "month", label: s.monthView },
            { value: "year", label: s.yearView },
          ]}
        />
      </div>
      {shownView === "month" ? (
        <DayGrid
          variant="full"
          month={shownMonth}
          focused={focused}
          onFocusedChange={(d) => {
            setFocused(d);
            if (d.getMonth() !== shownMonth.getMonth() || d.getFullYear() !== shownMonth.getFullYear()) goMonth(d);
          }}
          onPick={pick}
          rangePart={(d) => (sameDay(d, picked) ? "single" : null)}
          isDisabled={disabled}
          label={label ?? title}
          renderCell={cell}
          describeDay={(d) => {
            const n = eventsOn(d).length;
            return n ? countLabel(n) : undefined;
          }}
        />
      ) : (
        <UnitGrid
          className="grid-cols-2! @md/calendar:grid-cols-3!"
          items={months}
          columns={3}
          label={label ?? title}
          isSelected={() => false}
          isCurrent={(d) => d.getFullYear() === today().getFullYear() && d.getMonth() === today().getMonth()}
          focused={unitFocus}
          onFocusedChange={setUnitFocus}
          onPick={(d) => {
            goMonth(d);
            goView("month");
          }}
          renderExtra={(d) => {
            const n = monthCount(d);
            return n ? <span className="text-small text-ink-faint">{countLabel(n)}</span> : null;
          }}
        />
      )}
      {shownView === "month" && picked && pickedEvents.length > 0 && (
        <section aria-label={dateLabel(picked, s)} className={cn("flex flex-col gap-1", !onEventClick && "@lg/calendar:hidden")}>
          <h3 className="text-label text-ink">{dateLabel(picked, s)}</h3>
          <ul className="flex flex-col gap-1">
            {pickedEvents.map((e) => (
              <li key={e.id}>
                {onEventClick ? (
                  <button
                    type="button"
                    onClick={() => onEventClick(e)}
                    className={cn(
                      "flex min-h-hit w-full cursor-pointer items-center gap-2 rounded-md px-3 text-start text-body hover:bg-paper-shade",
                      transitionColors,
                      focusRing,
                    )}
                  >
                    <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dotClass[e.tone ?? "accent"])} />
                    {e.title}
                  </button>
                ) : (
                  <span className="flex min-h-hit items-center gap-2 px-3 text-body">
                    <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dotClass[e.tone ?? "accent"])} />
                    {e.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
