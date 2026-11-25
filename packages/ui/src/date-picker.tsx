"use client";

import { Popover } from "@base-ui/react/popover";
import { tokens } from "@thichhoc-org/tokens";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { DayGrid, HeaderArrow, outOfBounds, UnitGrid, type RangePart, type UnitItem } from "./calendar-grid.js";
import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import {
  addMonths,
  compareDays,
  formatDate,
  isoWeek,
  monthYearLabel,
  parseDate,
  resolvePreset,
  sameDay,
  startOf,
  startOfWeek,
  addDays,
  toIsoDate,
  today,
  type DatePickerType,
  type DatePresetKey,
  type DateRange,
} from "./dates.js";
import { controlClass, FieldFrame, fieldButton, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { CalendarIcon, ClearIcon } from "./icons.js";
import { describedBy, PickerShell, useCoarsePointer } from "./picker-shell.js";
import { formatString, type Strings } from "./strings.js";
import { POPUP_COLLISION_PADDING } from "./popup.js";
import { useStrings } from "./theme-provider.js";

/** A custom quick pick: a day (DatePicker) or a range (DateRangePicker). */
export interface DatePreset {
  label: string;
  value: Date | DateRange;
}

interface DateFieldCommon extends FieldShellProps {
  size?: FieldSize;
  variant?: FieldVariant;
  /** What is picked: a day, a week (its Monday), a month, a quarter or a year (their first day). */
  type?: DatePickerType;
  /** Days before it are disabled. */
  min?: Date;
  /** Days after it are disabled. */
  max?: Date;
  /** Days that cannot be picked (Sundays, holidays). */
  isDateDisabled?: (date: Date) => boolean;
  /** Quick picks beside the calendar: built-in keys ("today", "last7Days"…) or `{ label, value }`. */
  presets?: readonly (DatePresetKey | DatePreset)[];
  placeholder?: string;
  /** A clear button while there is a value. */
  clearable?: boolean;
  /** "auto": the browser's own picker on a coarse pointer (single date / week / month, no presets). */
  native?: "auto" | boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submits `yyyy-mm-dd` (a range: twice) under this name. */
  name?: string;
  /** Layout only. */
  className?: string;
}

export interface DatePickerProps extends DateFieldCommon {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
}

export interface DateRangePickerProps extends DateFieldCommon {
  value?: DateRange;
  defaultValue?: DateRange;
  /** Called once both ends are picked, on clear and on a preset. */
  onValueChange?: (value: DateRange) => void;
}

/** The base grid of each type, and the levels the header title steps up through. */
type View = "days" | "months" | "quarters" | "years";
const baseView: Record<DatePickerType, View> = { date: "days", week: "days", month: "months", quarter: "quarters", year: "years" };

function presetLabel(key: DatePresetKey, s: Strings): string {
  return s[key];
}

interface PanelProps {
  type: DatePickerType;
  /** The day the panel opens on. */
  anchor: Date;
  rangePart: (date: Date) => RangePart;
  onPick: (date: Date) => void;
  onHover?: (date: Date | null) => void;
  isDisabled: (date: Date) => boolean;
  min?: Date;
  max?: Date;
  presets: { label: string; apply: () => void }[];
}

/** The popup: presets, header (arrows and a title that steps up to months / years) and the grid. */
function CalendarPanel({ type, anchor, rangePart, onPick, onHover, isDisabled, min, max, presets }: PanelProps) {
  const s = useStrings();
  const base = baseView[type];
  const [view, setView] = useState<View>(base);
  const [focused, setFocused] = useState(anchor);
  const [unitFocus, setUnitFocus] = useState<number | null>(null);
  const year = focused.getFullYear();
  const pageStart = Math.floor(year / 12) * 12;

  const unitOut = (start: Date, end: Date) => outOfBounds(end, min, undefined) || outOfBounds(start, undefined, max);

  let title: string;
  let titleAction: (() => void) | undefined;
  let titleName: string | undefined;
  let step: (dir: 1 | -1) => void;
  let arrows: [string, string];
  let grid: ReactNode;

  if (view === "days") {
    title = monthYearLabel(focused, s);
    titleAction = () => setView("months");
    titleName = s.chooseMonth;
    step = (dir) => setFocused(addMonths(focused, dir));
    arrows = [s.previousMonth, s.nextMonth];
    grid = (
      <DayGrid
        month={focused}
        focused={focused}
        onFocusedChange={setFocused}
        onPick={onPick}
        rangePart={rangePart}
        isDisabled={isDisabled}
        onHover={onHover}
        weekNumbers={type === "week"}
        weekMode={type === "week"}
        label={title}
      />
    );
  } else if (view === "years") {
    title = `${pageStart} – ${pageStart + 11}`;
    step = (dir) => setFocused(new Date(year + dir * 12, focused.getMonth(), 1));
    arrows = [s.previousYears, s.nextYears];
    const items: UnitItem[] = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(pageStart + i, 0, 1);
      return { date: d, label: String(pageStart + i), name: String(pageStart + i), disabled: unitOut(d, new Date(pageStart + i, 11, 31)) };
    });
    grid = (
      <UnitGrid
        items={items}
        columns={3}
        label={title}
        isSelected={(d) => base === "years" && rangePart(d) !== null}
        isCurrent={(d) => d.getFullYear() === today().getFullYear()}
        focused={unitFocus ?? year - pageStart}
        onFocusedChange={(i) => {
          setUnitFocus(i);
          setFocused(new Date(pageStart + i, focused.getMonth(), 1));
        }}
        onPick={(d) => {
          if (base === "years") return onPick(d);
          setFocused(new Date(d.getFullYear(), focused.getMonth(), 1));
          setUnitFocus(null);
          setView(base === "quarters" ? "quarters" : "months");
        }}
      />
    );
  } else {
    const quarters = view === "quarters";
    title = String(year);
    titleAction = () => {
      setUnitFocus(null);
      setView("years");
    };
    titleName = s.chooseYear;
    step = (dir) => setFocused(new Date(year + dir, focused.getMonth(), 1));
    arrows = [s.previousYear, s.nextYear];
    const items: UnitItem[] = quarters
      ? Array.from({ length: 4 }, (_, q) => {
          const d = new Date(year, q * 3, 1);
          const label = formatString(s.quarterValue, { quarter: q + 1, year });
          return { date: d, label: `Q${q + 1}`, name: label, disabled: unitOut(d, new Date(year, q * 3 + 3, 0)) };
        })
      : Array.from({ length: 12 }, (_, m) => {
          const d = new Date(year, m, 1);
          return { date: d, label: s.monthShort[m]!, name: monthYearLabel(d, s), disabled: unitOut(d, new Date(year, m + 1, 0)) };
        });
    const at = quarters ? Math.floor(focused.getMonth() / 3) : focused.getMonth();
    grid = (
      <UnitGrid
        items={items}
        columns={quarters ? 4 : 3}
        label={title}
        isSelected={(d) => base === view && rangePart(d) !== null}
        isCurrent={(d) => d.getFullYear() === today().getFullYear() && (quarters ? Math.floor(d.getMonth() / 3) === Math.floor(today().getMonth() / 3) : d.getMonth() === today().getMonth())}
        focused={unitFocus ?? at}
        onFocusedChange={(i) => {
          setUnitFocus(i);
          setFocused(new Date(year, quarters ? i * 3 : i, 1));
        }}
        onPick={(d) => {
          if (base === view) return onPick(d);
          setFocused(d);
          setUnitFocus(null);
          setView("days");
        }}
      />
    );
  }

  return (
    <div className="flex flex-col sm:flex-row">
      {presets.length > 0 && (
        <div
          role="group"
          aria-label={s.presets}
          className="flex gap-1 overflow-x-auto border-b border-rule p-1 sm:flex-col sm:overflow-visible sm:border-e sm:border-b-0"
        >
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={p.apply}
              className={cn(
                "min-h-hit shrink-0 cursor-pointer rounded-sm px-3 text-start text-body whitespace-nowrap text-ink hover:bg-paper-shade",
                transitionColors,
                focusRingInset,
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      <div className="flex w-[calc(var(--hit)*7+var(--spacing)*2)] max-w-full flex-col p-1">
        <div className="flex items-center gap-1 pb-1">
          <HeaderArrow direction="previous" label={arrows[0]} onClick={() => step(-1)} />
          {titleAction ? (
            <button
              type="button"
              onClick={titleAction}
              aria-label={`${title}, ${titleName}`}
              className={cn(
                "min-h-hit flex-1 cursor-pointer rounded-md px-2 text-label text-ink hover:bg-paper-shade",
                transitionColors,
                focusRingInset,
              )}
            >
              {title}
            </button>
          ) : (
            <span aria-live="polite" className="flex-1 text-center text-label text-ink">
              {title}
            </span>
          )}
          <HeaderArrow direction="next" label={arrows[1]} onClick={() => step(1)} />
        </div>
        {grid}
      </div>
    </div>
  );
}

/** Where `date` sits in `[start, end]` (by day). */
function partOf(date: Date, start: Date | null, end: Date | null): RangePart {
  if (!start) return null;
  if (!end || sameDay(start, end)) return sameDay(date, start) ? "single" : null;
  if (sameDay(date, start)) return "start";
  if (sameDay(date, end)) return "end";
  return compareDays(date, start) > 0 && compareDays(date, end) < 0 ? "middle" : null;
}

/** The end of the unit that starts at `date` (a week's Sunday, a month's last day…). */
function endOf(date: Date, type: DatePickerType): Date {
  switch (type) {
    case "date":
      return date;
    case "week":
      return addDays(startOfWeek(date), 6);
    case "month":
      return new Date(date.getFullYear(), date.getMonth() + 1, 0);
    case "quarter":
      return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 0);
    case "year":
      return new Date(date.getFullYear(), 11, 31);
  }
}

/** For unit grids a unit is "in" the selection when its first day is. */
function unitPart(date: Date, type: DatePickerType, start: Date | null, end: Date | null): RangePart {
  if (type === "date") return partOf(date, start, end);
  if (type === "week") {
    if (!start) return null;
    return partOf(date, startOfWeek(start), endOf(end ?? start, "week"));
  }
  if (!start) return null;
  const a = startOf(start, type);
  const b = startOf(end ?? start, type);
  return partOf(startOf(date, type), a, b);
}

function useControlled<T>(value: T | undefined, defaultValue: T): [T, (v: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const current = value === undefined ? inner : value;
  return [current, (v: T) => value === undefined && setInner(v)];
}

/** The input type of the browser's own picker for `type`, when it has one. */
const nativeTypes: Partial<Record<DatePickerType, string>> = { date: "date", week: "week", month: "month" };

function nativeValue(date: Date | null, type: DatePickerType): string {
  if (!date) return "";
  if (type === "month") return toIsoDate(date).slice(0, 7);
  if (type === "week") {
    const w = isoWeek(date);
    return `${w.year}-W${String(w.week).padStart(2, "0")}`;
  }
  return toIsoDate(date);
}

function fromNative(text: string, type: DatePickerType): Date | null {
  if (!text) return null;
  if (type === "week") {
    const m = /^(\d{4})-W(\d{2})$/.exec(text);
    if (!m) return null;
    // ISO week 1 holds 4 January.
    return addDays(startOfWeek(new Date(Number(m[1]), 0, 4)), (Number(m[2]) - 1) * 7);
  }
  const [y, mo, d] = text.split("-").map(Number);
  return new Date(y!, mo! - 1, d ?? 1);
}

const frameButton = "relative h-full min-w-0 flex-1 cursor-pointer truncate bg-transparent text-start text-body outline-none disabled:cursor-not-allowed";

/**
 * A labelled field that picks a day, week, month, quarter or year from a calendar popup; a day can also be typed as
 * dd/mm/yyyy. Weeks start on Monday. Spec: docs/components/date-picker.md.
 */
export function DatePicker(props: DatePickerProps) {
  const { value, defaultValue = null, onValueChange, ...rest } = props;
  const [current, setCurrent] = useControlled<Date | null>(value, defaultValue);
  return (
    <DateField
      {...rest}
      range={false}
      start={current}
      end={current}
      commit={(start) => {
        setCurrent(start);
        onValueChange?.(start);
      }}
    />
  );
}

/** A labelled field that picks a range of days (or weeks, months…) with two clicks. Spec: docs/components/date-picker.md. */
export function DateRangePicker(props: DateRangePickerProps) {
  const { value, defaultValue = [null, null], onValueChange, ...rest } = props;
  const [current, setCurrent] = useControlled<DateRange>(value, defaultValue);
  return (
    <DateField
      {...rest}
      range
      start={current[0]}
      end={current[1]}
      commit={(start, end) => {
        setCurrent([start, end]);
        onValueChange?.([start, end]);
      }}
    />
  );
}

interface DateFieldProps extends DateFieldCommon {
  range: boolean;
  start: Date | null;
  end: Date | null;
  commit: (start: Date | null, end: Date | null) => void;
}

function DateField({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  variant = "outlined",
  type = "date",
  min,
  max,
  isDateDisabled,
  presets = [],
  placeholder,
  clearable = true,
  native = "auto",
  disabled = false,
  readOnly = false,
  required = false,
  name,
  className,
  range,
  start,
  end,
  commit,
}: DateFieldProps) {
  const s = useStrings();
  const id = useId();
  const coarse = useCoarsePointer();
  const frameRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Date | null>(null);
  const [hover, setHover] = useState<Date | null>(null);
  const shown = start ? formatDate(start, type, s) : "";
  const [text, setText] = useState(shown);
  const [typedError, setTypedError] = useState<string | undefined>();
  const [lastShown, setLastShown] = useState(shown);
  if (shown !== lastShown) {
    // The value changed from outside (or a pick): show it.
    setLastShown(shown);
    setText(shown);
    setTypedError(undefined);
  }

  const isDisabled = (d: Date) => outOfBounds(d, min, max) || (isDateDisabled?.(d) ?? false);
  const useNative = !range && presets.length === 0 && !!nativeTypes[type] && (native === true || (native === "auto" && coarse));
  const typed = !range && type === "date" && !useNative;
  const interactive = !disabled && !readOnly;
  const shownError = error || typedError;
  const described = describedBy(id, hint, shownError);
  const hasValue = !!start || !!end;

  function setOpenState(next: boolean) {
    if (next && !interactive) return;
    setOpen(next);
    setPending(null);
    setHover(null);
  }

  function pick(d: Date) {
    const unit = startOf(d, type);
    if (!range) {
      commit(unit, unit);
      setOpenState(false);
      return;
    }
    if (!pending) {
      setPending(unit);
      return;
    }
    const [a, b] = compareDays(unit, pending) < 0 ? [unit, pending] : [pending, unit];
    commit(a, startOf(b, type));
    setOpenState(false);
  }

  const resolved = presets.map((p) => {
    if (typeof p === "string") {
      const [a, b] = resolvePreset(p);
      return { label: presetLabel(p, s), apply: () => (commit(startOf(a, type), range ? startOf(b, type) : startOf(a, type)), setOpenState(false)) };
    }
    const v = p.value;
    return {
      label: p.label,
      apply: () => {
        if (v instanceof Date) commit(startOf(v, type), startOf(v, type));
        else commit(v[0] && startOf(v[0], type), v[1] && startOf(v[1], type));
        setOpenState(false);
      },
    };
  });

  function rangePart(d: Date): RangePart {
    if (pending) {
      const other = hover ?? pending;
      const [a, b] = compareDays(other, pending) < 0 ? [other, pending] : [pending, other];
      return unitPart(d, type, a, type === "date" ? b : endOf(startOf(b, type), type));
    }
    if (!start) return null;
    return unitPart(d, type, start, range ? end : start);
  }

  function commitText() {
    const t = text.trim();
    if (t === "") {
      setTypedError(undefined);
      if (start) commit(null, null);
      return;
    }
    const d = parseDate(t);
    if (!d) return setTypedError(s.invalidDate);
    if (isDisabled(d)) return setTypedError(s.dateUnavailable);
    setTypedError(undefined);
    if (!sameDay(d, start)) commit(d, d);
    else setText(formatDate(d, "date", s));
  }

  const display = range
    ? start || end
      ? `${start ? formatDate(start, type, s) : "…"} – ${end ? formatDate(end, type, s) : "…"}`
      : ""
    : shown;

  const clear =
    clearable && interactive && (typed ? text !== "" : hasValue) ? (
      <button
        type="button"
        aria-label={s.clear}
        className={fieldButton}
        onClick={() => {
          setText("");
          setTypedError(undefined);
          commit(null, null);
        }}
      >
        <ClearIcon aria-hidden />
      </button>
    ) : null;

  const hidden =
    name && (range ? [start, end] : [start]).map((d, i) => <input key={i} type="hidden" name={name} value={d ? toIsoDate(d) : ""} />);

  if (useNative) {
    return (
      <PickerShell id={id} label={label} hideLabel={hideLabel} hint={hint} error={shownError} className={className}>
        <FieldFrame size={size} variant={variant} invalid={!!shownError} disabled={disabled} readOnly={readOnly}>
          <input
            id={id}
            type={nativeTypes[type]}
            value={nativeValue(start, type)}
            min={min && nativeValue(min, type)}
            max={max && nativeValue(max, type)}
            onChange={(e) => {
              const d = fromNative(e.target.value, type);
              commit(d && startOf(d, type), d && startOf(d, type));
            }}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            name={name}
            aria-invalid={!!shownError || undefined}
            aria-describedby={described}
            className={controlClass()}
          />
        </FieldFrame>
      </PickerShell>
    );
  }

  const anchor = pending ?? start ?? (min && compareDays(today(), min) < 0 ? min : max && compareDays(today(), max) > 0 ? max : today());

  return (
    <PickerShell id={id} label={label} hideLabel={hideLabel} hint={hint} error={shownError} className={className}>
      <Popover.Root open={open} onOpenChange={setOpenState}>
        <div ref={frameRef}>
          <FieldFrame
            size={size}
            variant={variant}
            invalid={!!shownError}
            disabled={disabled}
            readOnly={readOnly}
            frameClassName={cn(!typed && interactive && "cursor-pointer", open && !shownError && "border-accent")}
            suffix={
              <span className="flex items-center gap-1">
                {clear}
                {typed ? (
                  <Popover.Trigger aria-label={s.openCalendar} disabled={!interactive} className={fieldButton}>
                    <CalendarIcon aria-hidden />
                  </Popover.Trigger>
                ) : (
                  <CalendarIcon aria-hidden className="pointer-events-none" />
                )}
              </span>
            }
          >
            {typed ? (
              <input
                id={id}
                value={text}
                placeholder={placeholder ?? s.datePlaceholder}
                inputMode="numeric"
                autoComplete="off"
                onChange={(e) => setText(e.target.value)}
                onBlur={commitText}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitText();
                  } else if (e.key === "ArrowDown" && e.altKey) {
                    e.preventDefault();
                    setOpenState(true);
                  }
                }}
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                aria-invalid={!!shownError || undefined}
                aria-describedby={described}
                className={controlClass()}
              />
            ) : (
              <Popover.Trigger
                id={id}
                disabled={disabled}
                aria-invalid={!!shownError || undefined}
                aria-describedby={described}
                aria-haspopup="dialog"
                className={cn(frameButton, display ? "text-inherit" : "text-ink-faint")}
              >
                {display || placeholder || s.datePlaceholder}
              </Popover.Trigger>
            )}
          </FieldFrame>
        </div>
        {hidden}
        <Popover.Portal>
          <Popover.Positioner anchor={frameRef} side="bottom" align="start" sideOffset={tokens.space.unit} collisionPadding={POPUP_COLLISION_PADDING} className="z-50 outline-none">
            <Popover.Popup
              ref={popupRef}
              aria-label={label}
              initialFocus={() => popupRef.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ?? true}
              className={cn(
                "max-w-(--available-width) overflow-auto rounded-md border border-rule bg-paper-card font-body text-ink shadow-2 outline-none",
                "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
                "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:ease-exit data-starting-style:scale-95 data-starting-style:opacity-0",
              )}
            >
              <CalendarPanel
                type={type}
                anchor={anchor}
                rangePart={rangePart}
                onPick={pick}
                onHover={range && pending ? setHover : undefined}
                isDisabled={isDisabled}
                min={min}
                max={max}
                presets={resolved}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </PickerShell>
  );
}

