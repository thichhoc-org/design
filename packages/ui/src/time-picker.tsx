"use client";

import { Popover } from "@base-ui/react/popover";
import { tokens } from "@thichhoc-org/tokens";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { cn } from "./cn.js";
import { minutesToTime, parseTime, timeToMinutes, type TimeRange } from "./dates.js";
import { controlClass, FieldFrame, fieldButton, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { CheckIcon, ClearIcon, ClockIcon } from "./icons.js";
import { describedBy, PickerShell, useCoarsePointer } from "./picker-shell.js";
import { POPUP_COLLISION_PADDING } from "./popup.js";
import { useStrings } from "./theme-provider.js";

interface TimeFieldCommon extends FieldShellProps {
  size?: FieldSize;
  variant?: FieldVariant;
  /** Minutes between the slots of the list. Typing accepts any minute. */
  step?: number;
  /** Earliest time, `"HH:mm"`. */
  min?: string;
  /** Latest time, `"HH:mm"`. */
  max?: string;
  placeholder?: string;
  clearable?: boolean;
  /** "auto": the browser's own `<input type="time">` on a coarse pointer. */
  native?: "auto" | boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  /** Layout only. */
  className?: string;
}

export interface TimePickerProps extends TimeFieldCommon {
  /** `"HH:mm"`, 24-hour; null = empty. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface TimeRangePickerProps extends TimeFieldCommon {
  value?: TimeRange;
  defaultValue?: TimeRange;
  /** Every change of either end. */
  onValueChange?: (value: TimeRange) => void;
}

/** The list's slots: every `step` minutes from `min` to `max`. */
export function timeSlots(step = 15, min = "00:00", max = "23:59"): string[] {
  const out: string[] = [];
  const stepMin = Math.max(1, Math.round(step));
  for (let m = timeToMinutes(min); m <= timeToMinutes(max); m += stepMin) out.push(minutesToTime(m));
  return out;
}

interface TimeInputProps extends Omit<TimeFieldCommon, "label" | "hideLabel" | "hint" | "className"> {
  id: string;
  /** The input's own name when it is one end of a range ("Giờ học, từ"). */
  ariaLabel?: string;
  describedBy?: string;
  invalid: boolean;
  value: string | null;
  onCommit: (value: string | null) => void;
  /** A typed text that is not a time (or out of bounds) — the shell shows the error. */
  onTypedError: (error: string | undefined) => void;
  /** Slots at or before this time are hidden (a range's end). */
  after?: string | null;
}

function TimeInput({
  id,
  ariaLabel,
  describedBy: described,
  invalid,
  value,
  onCommit,
  onTypedError,
  after,
  size = "md",
  variant = "outlined",
  step = 15,
  min = "00:00",
  max = "23:59",
  placeholder,
  clearable = true,
  native = "auto",
  disabled = false,
  readOnly = false,
  required = false,
  name,
}: TimeInputProps) {
  const s = useStrings();
  const coarse = useCoarsePointer();
  const frameRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(value ?? "");
  const [last, setLast] = useState(value);
  const slots = timeSlots(step, min, max).filter((t) => !after || timeToMinutes(t) > timeToMinutes(after));
  const [active, setActive] = useState(-1);
  if (value !== last) {
    setLast(value);
    setText(value ?? "");
  }
  const interactive = !disabled && !readOnly;
  const listId = `${id}-list`;

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector(`#${CSS.escape(`${id}-opt-${active}`)}`)?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, id]);

  function openList() {
    if (!interactive) return;
    const at = value ? slots.findIndex((t) => t >= value) : -1;
    setActive(at >= 0 ? at : 0);
    setOpen(true);
  }

  function commitText() {
    const t = text.trim();
    if (t === "") {
      onTypedError(undefined);
      if (value !== null) onCommit(null);
      return;
    }
    const parsed = parseTime(t);
    if (!parsed || timeToMinutes(parsed) < timeToMinutes(min) || timeToMinutes(parsed) > timeToMinutes(max)) {
      onTypedError(s.invalidTime);
      return;
    }
    onTypedError(undefined);
    setText(parsed);
    if (parsed !== value) onCommit(parsed);
  }

  function choose(t: string) {
    setOpen(false);
    setText(t);
    onTypedError(undefined);
    if (t !== value) onCommit(t);
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      const n = slots.length;
      if (n) setActive((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0 && slots[active]) choose(slots[active]!);
      else commitText();
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  if (native === true || (native === "auto" && coarse)) {
    return (
      <FieldFrame size={size} variant={variant} invalid={invalid} disabled={disabled} readOnly={readOnly}>
        <input
          id={id}
          type="time"
          step={step * 60}
          min={min}
          max={max}
          value={value ?? ""}
          onChange={(e) => onCommit(e.target.value || null)}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          name={name}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          aria-describedby={described}
          className={controlClass()}
        />
      </FieldFrame>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={(o) => (o ? openList() : setOpen(false))}>
      <div ref={frameRef} className="min-w-0 flex-1">
        <FieldFrame
          size={size}
          variant={variant}
          invalid={invalid}
          disabled={disabled}
          readOnly={readOnly}
          frameClassName={cn(open && !invalid && "border-accent")}
          suffix={
            <span className="flex items-center gap-1">
              {clearable && interactive && text !== "" && (
                <button
                  type="button"
                  aria-label={s.clear}
                  className={fieldButton}
                  onClick={() => {
                    setText("");
                    onTypedError(undefined);
                    onCommit(null);
                    inputRef.current?.focus();
                  }}
                >
                  <ClearIcon aria-hidden />
                </button>
              )}
              <Popover.Trigger aria-label={s.chooseTime} disabled={!interactive} className={fieldButton}>
                <ClockIcon aria-hidden />
              </Popover.Trigger>
            </span>
          }
        >
          <input
            ref={inputRef}
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="none"
            aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
            aria-label={ariaLabel}
            aria-invalid={invalid || undefined}
            aria-describedby={described}
            value={text}
            placeholder={placeholder ?? s.timePlaceholder}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            onBlur={commitText}
            onKeyDown={onKeyDown}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            className={cn(controlClass(), "tabular-nums")}
          />
        </FieldFrame>
        {name && <input type="hidden" name={name} value={value ?? ""} />}
      </div>
      <Popover.Portal>
        <Popover.Positioner anchor={frameRef} side="bottom" align="start" sideOffset={tokens.space.unit} collisionPadding={POPUP_COLLISION_PADDING} className="z-50 outline-none">
          <Popover.Popup
            initialFocus={false}
            finalFocus={false}
            className={cn(
              "max-h-[min(var(--available-height),calc(var(--hit)*6.5))] w-(--anchor-width) overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:ease-exit data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            <div ref={listRef} id={listId} role="listbox" aria-label={ariaLabel ?? s.chooseTime}>
              {slots.map((t, i) => (
                <div
                  key={t}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={t === value}
                  // Keep the focus in the input.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(t)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex min-h-hit cursor-pointer items-center gap-2 rounded-sm px-3 text-body tabular-nums select-none",
                    i === active && "bg-paper-shade",
                    t === value && "font-semibold text-accent",
                  )}
                >
                  <span className="flex-1">{t}</span>
                  {t === value && <CheckIcon aria-hidden className="size-icon" />}
                </div>
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** A labelled 24-hour time field: typed `hh:mm`, or picked from a list of slots. Spec: docs/components/time-picker.md. */
export function TimePicker({ label, hideLabel, hint, error, value, defaultValue = null, onValueChange, className, ...rest }: TimePickerProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value === undefined ? inner : value;
  const [typedError, setTypedError] = useState<string | undefined>();
  const shown = error || typedError;
  return (
    <PickerShell id={id} label={label} hideLabel={hideLabel} hint={hint} error={shown} className={className}>
      <TimeInput
        {...rest}
        id={id}
        value={current}
        invalid={!!shown}
        describedBy={describedBy(id, hint, shown)}
        onTypedError={setTypedError}
        onCommit={(v) => {
          if (value === undefined) setInner(v);
          onValueChange?.(v);
        }}
      />
    </PickerShell>
  );
}

/** Two time fields, "from" and "to", as one labelled group; the end list starts after the start. */
export function TimeRangePicker({
  label,
  hideLabel,
  hint,
  error,
  value,
  defaultValue = [null, null],
  onValueChange,
  name,
  className,
  ...rest
}: TimeRangePickerProps) {
  const s = useStrings();
  const id = useId();
  const [inner, setInner] = useState<TimeRange>(defaultValue);
  const current = value === undefined ? inner : value;
  const [typedError, setTypedError] = useState<[string | undefined, string | undefined]>([undefined, undefined]);
  const [start, end] = current;
  const order = start && end && timeToMinutes(end) <= timeToMinutes(start) ? s.invalidTime : undefined;
  const shown = error || typedError[0] || typedError[1] || order;
  const described = describedBy(id, hint, shown);
  const set = (next: TimeRange) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  return (
    <PickerShell id={id} group label={label} hideLabel={hideLabel} hint={hint} error={shown} className={className}>
      <div className="flex items-center gap-2">
        <TimeInput
          {...rest}
          id={`${id}-start`}
          name={name}
          ariaLabel={`${label}, ${s.rangeStart}`}
          value={start}
          invalid={!!shown}
          describedBy={described}
          onTypedError={(e) => setTypedError(([, b]) => [e, b])}
          onCommit={(v) => set([v, end])}
        />
        <span aria-hidden className="text-ink-faint">
          –
        </span>
        <TimeInput
          {...rest}
          id={`${id}-end`}
          name={name}
          ariaLabel={`${label}, ${s.rangeEnd}`}
          value={end}
          after={start}
          invalid={!!shown}
          describedBy={described}
          onTypedError={(e) => setTypedError(([a]) => [a, e])}
          onCommit={(v) => set([start, v])}
        />
      </div>
    </PickerShell>
  );
}
