/*
 * Plain-date helpers shared by DatePicker, TimePicker and Calendar. Every date is a local date at 00:00 (no time, no
 * time zone); weeks start on Monday and week numbers are ISO 8601; dates are written dd/mm/yyyy. Flutter: `ThDates`
 * (dates.dart), with the same test table. Spec: docs/components/date-picker.md, time-picker.md.
 */
import { formatString, type Strings } from "./strings.js";

/** The unit a date picker picks. */
export type DatePickerType = "date" | "week" | "month" | "quarter" | "year";

/** A range of dates; either end may still be missing. */
export type DateRange = readonly [start: Date | null, end: Date | null];

/** A range of `"HH:mm"` times. */
export type TimeRange = readonly [start: string | null, end: string | null];

/** `date` at local midnight. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Today at local midnight. */
export function today(): Date {
  return startOfDay(new Date());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** `months` later, the day clamped to the target month's length (31/01 + 1 → 28/02). */
export function addMonths(date: Date, months: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), last));
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** The Monday of `date`'s week. */
export function startOfWeek(date: Date): Date {
  return addDays(startOfDay(date), -weekdayIndex(date));
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** `date` normalised to the start of its `type` unit: a week's Monday, a month's 1st, a quarter's first day, 1 January. */
export function startOf(date: Date, type: DatePickerType): Date {
  switch (type) {
    case "date":
      return startOfDay(date);
    case "week":
      return startOfWeek(date);
    case "month":
      return startOfMonth(date);
    case "quarter":
      return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1);
    case "year":
      return new Date(date.getFullYear(), 0, 1);
  }
}

/** True when `a` and `b` are the same calendar day (null-safe). */
export function sameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Days from `a` to `b` (calendar days, daylight saving ignored). */
export function compareDays(a: Date, b: Date): number {
  return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
}

/** The ISO 8601 week number and its week-year: 1/1/2026 → week 1 of 2026; 1/1/2027 → week 53 of 2026. */
export function isoWeek(date: Date): { week: number; year: number } {
  const thursday = addDays(startOfWeek(date), 3);
  const year = thursday.getFullYear();
  const jan1 = new Date(year, 0, 1);
  return { week: Math.floor(compareDays(thursday, jan1) / 7) + 1, year };
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** `yyyy-mm-dd`, the value a form submits. */
export function toIsoDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The text a picker shows: date "26/11/2026", week strings `weekValue` ("Tuần 48, 2026"), month "11/2026",
 * quarter strings `quarterValue` ("Quý 4/2026"), year "2026".
 */
export function formatDate(date: Date, type: DatePickerType = "date", strings?: Pick<Strings, "weekValue" | "quarterValue">): string {
  const y = pad(date.getFullYear(), 4);
  switch (type) {
    case "date":
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${y}`;
    case "week": {
      const w = isoWeek(date);
      return formatString(strings?.weekValue ?? "Tuần {week}, {year}", { week: w.week, year: w.year });
    }
    case "month":
      return `${pad(date.getMonth() + 1)}/${y}`;
    case "quarter":
      return formatString(strings?.quarterValue ?? "Quý {quarter}/{year}", { quarter: Math.floor(date.getMonth() / 3) + 1, year: y });
    case "year":
      return y;
  }
}

/**
 * A typed day: `d/m/yyyy` or `dd/mm/yyyy` with `/`, `-`, `.` or spaces between, or eight digits `ddmmyyyy`. The year
 * has four digits. Null when it is not a real date (31/02/2026).
 */
export function parseDate(text: string): Date | null {
  const t = text.trim();
  const m = /^(\d{1,2})[/.\-\s]+(\d{1,2})[/.\-\s]+(\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return null;
  const date = new Date(y, mo - 1, d);
  if (y < 100) date.setFullYear(y);
  return date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

/** A typed time: `7:30`, `07:30`, `0730`, `7h30`, `7g30`, `7` → `"HH:mm"` (24 h). Null when it is not a time. */
export function parseTime(text: string): string | null {
  const t = text.trim().toLowerCase();
  const m = /^(\d{1,2})(?:[:hg.]\s*(\d{1,2})?)?$/.exec(t) ?? /^(\d{2})(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] === undefined ? 0 : Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

/** Minutes since midnight of an `"HH:mm"` string. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h! * 60 + m!;
}

/** `"HH:mm"` of minutes since midnight. */
export function minutesToTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** A day cell's accessible name from strings `dateLabel`. */
export function dateLabel(date: Date, s: Pick<Strings, "dateLabel" | "weekdayNames" | "monthNames">): string {
  return formatString(s.dateLabel, {
    weekday: s.weekdayNames[weekdayIndex(date)]!,
    day: date.getDate(),
    month: date.getMonth() + 1,
    monthName: s.monthNames[date.getMonth()]!,
    year: date.getFullYear(),
  });
}

/** The calendar header from strings `monthYear`. */
export function monthYearLabel(date: Date, s: Pick<Strings, "monthYear" | "monthNames">): string {
  return formatString(s.monthYear, { month: date.getMonth() + 1, monthName: s.monthNames[date.getMonth()]!, year: date.getFullYear() });
}

/** Built-in quick picks: single dates take `today` and `yesterday`; ranges take them all. */
export type DatePresetKey = "today" | "yesterday" | "last7Days" | "last30Days" | "thisWeek" | "thisMonth";

/** What a preset key stands for, counted from `now`. */
export function resolvePreset(key: DatePresetKey, now: Date = today()): readonly [Date, Date] {
  const d = startOfDay(now);
  switch (key) {
    case "today":
      return [d, d];
    case "yesterday":
      return [addDays(d, -1), addDays(d, -1)];
    case "last7Days":
      return [addDays(d, -6), d];
    case "last30Days":
      return [addDays(d, -29), d];
    case "thisWeek":
      return [startOfWeek(d), d];
    case "thisMonth":
      return [startOfMonth(d), d];
  }
}
