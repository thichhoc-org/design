"use client";

/*
 * FormList: rows of fields the user adds, removes and reorders (students, answer choices). Spec:
 * docs/components/form.md#formlist.
 */
import { useContext, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { Button } from "./button.js";
import { fieldError, fieldHint, fieldLabel } from "./classes.js";
import { cn } from "./cn.js";
import { EMPTY_FIELD, EMPTY_FORM, fieldDomId, focusFirstControl, FormContext, noSubscribe } from "./form.js";
import type { FieldRegistration, Rule } from "./form-store.js";
import { IconButton } from "./icon-button.js";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, PlusIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** One row, as the render function sees it. */
export interface FormListRow {
  /** Stable across moves: use it as nothing else — the list keys its rows itself. */
  key: string;
  /** Position from 0. */
  index: number;
  /** The path of a value in this row: `row.name("text")` → `"choices.1.text"`; `row.name()` → `"choices.1"`. */
  name: (field?: string) => string;
  /** The row's name for buttons and announcements ("Đáp án 2"). */
  label: string;
}

export interface FormListProps {
  /** The array's path in the form. */
  name: string;
  /** The list's legend ("Đáp án"). */
  label: string;
  /** Keep the legend for screen readers only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  /** An error about the list as a whole (react-hook-form); a Form's rules on the list set it otherwise. */
  error?: string;
  /** Starting rows when the Form's `initialValues` has none. */
  initialValue?: readonly unknown[];
  /** Remove is off at this many rows. */
  min?: number;
  /** Add is off at this many rows. */
  max?: number;
  /** Rules on the whole array (`{ min: 2 }` → "chọn ít nhất 2"). */
  rules?: readonly Rule[];
  /** The value of a new row (default `{}`). */
  newItem?: () => unknown;
  /** Defaults to the theme's `formListAdd` ("Thêm dòng"). */
  addLabel?: string;
  /** Move up / down buttons on each row. Default true. */
  reorderable?: boolean;
  /** A row's name for its buttons (default: `formListRow`, "dòng 2"). */
  rowLabel?: (index: number) => string;
  /**
   * Controlled rows, when something else keeps the array (react-hook-form's `useFieldArray`: `fields.map(f => f.id)`).
   * With it the list calls `onAdd`, `onRemove` and `onMove` instead of changing values itself.
   */
  keys?: readonly string[];
  onAdd?: () => void;
  onRemove?: (index: number) => void;
  onMove?: (from: number, to: number) => void;
  disabled?: boolean;
  readOnly?: boolean;
  /** The fields of one row. */
  children: (row: FormListRow) => ReactNode;
  /** Layout only. */
  className?: string;
}

let nextKey = 0;
const newKey = () => `r${++nextKey}`;

type Action = "up" | "down" | "remove";

/**
 * Rows of fields with add, remove and move up / down. Keyboard: every button is in the Tab order; after a change
 * focus stays on the row that moved, lands on the next row after a removal, and on a new row's first field after an
 * add; each change is announced. Spec: docs/components/form.md.
 */
export function FormList({
  name,
  label,
  hideLabel = false,
  hint,
  error: errorProp,
  initialValue,
  min = 0,
  max = Infinity,
  rules = [],
  newItem = () => ({}),
  addLabel,
  reorderable = true,
  rowLabel,
  keys: keysProp,
  onAdd,
  onRemove,
  onMove,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  children,
  className,
}: FormListProps) {
  const s = useStrings();
  const ctx = useContext(FormContext);
  const localId = useId();
  const controlled = keysProp !== undefined;
  const store = controlled ? null : (ctx?.store ?? null);
  const root = useRef<HTMLFieldSetElement>(null);
  const reg = useRef<FieldRegistration>({
    rules: [],
    element: () => root.current,
  });
  reg.current.label = label;
  reg.current.rules = rules;
  useLayoutEffect(() => (store ? store.register(name, reg.current) : undefined), [store, name]);
  if (store) store.seed(name, initialValue);

  const snap = useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => (store ? store.field(name) : EMPTY_FIELD),
    () => (store ? store.field(name) : EMPTY_FIELD),
  );
  const { resetCount } = useSyncExternalStore(
    store?.subscribe ?? noSubscribe,
    () => store?.form() ?? EMPTY_FORM,
    () => EMPTY_FORM,
  );
  const items = Array.isArray(snap.value) ? (snap.value as unknown[]) : [];

  // Stable keys for uncontrolled rows: kept through moves, rebuilt on reset or when the array is replaced.
  const own = useRef<{ keys: string[]; reset: number }>({
    keys: [],
    reset: -1,
  });
  if (!controlled) {
    if (own.current.reset !== resetCount) own.current = { keys: [], reset: resetCount };
    const k = own.current.keys;
    while (k.length < items.length) k.push(newKey());
    k.length = items.length;
  }
  const keys = keysProp ?? own.current.keys;

  const disabled = disabledProp ?? ctx?.disabled ?? false;
  const readOnly = readOnlyProp ?? ctx?.readOnly ?? false;
  const editable = !disabled && !readOnly;
  const error = errorProp || snap.error;
  const id = ctx ? fieldDomId(ctx.idBase, name) : `${localId}-list`;
  const nameOfRow = (i: number) => rowLabel?.(i) ?? formatString(s.formListRow, { index: i + 1 });

  const [announcement, setAnnouncement] = useState("");
  const pending = useRef<{ key: string; action: Action | "first" } | { add: true } | null>(null);
  const list = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    if ("add" in p) return void root.current?.querySelector<HTMLElement>("[data-th-list-add]")?.focus();
    const row = list.current?.querySelector(`[data-th-row="${p.key}"]`);
    if (p.action === "first") return focusFirstControl(row);
    const order: Action[] =
      p.action === "up" ? ["up", "down", "remove"] : p.action === "down" ? ["down", "up", "remove"] : ["remove"];
    for (const a of order) {
      const b = row?.querySelector<HTMLButtonElement>(`[data-th-action="${a}"]`);
      if (b && !b.disabled) return b.focus();
    }
  });

  const add = () => {
    const index = keys.length;
    if (controlled) onAdd?.();
    else if (store) {
      own.current.keys.push(newKey());
      store.listChange(name, [...items, newItem()], (i) => i);
    }
    // the new key is known after render; focus its row's first field then
    pending.current = { key: "", action: "first" };
    setAnnouncement(formatString(s.formListAdded, { row: nameOfRow(index) }));
  };

  const remove = (index: number) => {
    const removed = nameOfRow(index);
    const next = keys[index + 1] ?? keys[index - 1];
    if (controlled) onRemove?.(index);
    else if (store) {
      own.current.keys.splice(index, 1);
      store.listChange(
        name,
        items.filter((_, i) => i !== index),
        (i) => (i === index ? -1 : i > index ? i - 1 : i),
      );
    }
    pending.current = next ? { key: next, action: "remove" } : { add: true };
    setAnnouncement(formatString(s.formListRemoved, { row: removed }));
  };

  const move = (from: number, to: number, action: Action) => {
    const key = keys[from]!;
    if (controlled) onMove?.(from, to);
    else if (store) {
      const k = own.current.keys;
      [k[from], k[to]] = [k[to]!, k[from]!];
      const next = [...items];
      [next[from], next[to]] = [next[to], next[from]];
      store.listChange(name, next, (i) => (i === from ? to : i === to ? from : i));
    }
    pending.current = { key, action };
    setAnnouncement(formatString(s.formListMoved, { row: nameOfRow(from), index: to + 1 }));
  };

  // after an add, the new row is the last one
  if (pending.current && "action" in pending.current && pending.current.action === "first" && !pending.current.key)
    pending.current.key = keys.at(-1) ?? "";

  return (
    <fieldset
      ref={root}
      id={id}
      data-th-field={name}
      disabled={disabled}
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      className={cn("flex min-w-0 flex-col", className)}
    >
      <legend className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className={cn(fieldHint, "mb-2")}>
          {hint}
        </p>
      )}
      {keys.length > 0 && (
        <ol ref={list} className="flex flex-col gap-3">
          {keys.map((key, index) => {
            const rowName = nameOfRow(index);
            const row: FormListRow = {
              key,
              index,
              label: rowName,
              name: (field) => (field ? `${name}.${index}.${field}` : `${name}.${index}`),
            };
            return (
              <li
                key={key}
                data-th-row={key}
                className="flex min-w-0 flex-col gap-2 rounded-lg border border-rule bg-paper-card p-3 sm:flex-row sm:items-start sm:gap-3"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-3">{children(row)}</div>
                {editable && (
                  <div className="flex shrink-0 items-center justify-end gap-2">
                    {reorderable && (
                      <>
                        <IconButton
                          data-th-action="up"
                          size="sm"
                          icon={<ArrowUpIcon />}
                          label={formatString(s.formListMoveUp, {
                            row: rowName,
                          })}
                          disabled={index === 0}
                          onClick={() => move(index, index - 1, "up")}
                        />
                        <IconButton
                          data-th-action="down"
                          size="sm"
                          icon={<ArrowDownIcon />}
                          label={formatString(s.formListMoveDown, {
                            row: rowName,
                          })}
                          disabled={index === keys.length - 1}
                          onClick={() => move(index, index + 1, "down")}
                        />
                      </>
                    )}
                    <IconButton
                      data-th-action="remove"
                      size="sm"
                      icon={<CloseIcon />}
                      label={formatString(s.formListRemove, { row: rowName })}
                      disabled={keys.length <= min}
                      onClick={() => remove(index)}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {editable && (
        <Button
          data-th-list-add=""
          type="button"
          size="sm"
          variant="secondary"
          leading={<PlusIcon />}
          disabled={keys.length >= max}
          onClick={add}
          className={cn("self-start", keys.length > 0 && "mt-3")}
        >
          {addLabel ?? s.formListAdd}
        </Button>
      )}
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {error}
          </p>
        )}
      </div>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </fieldset>
  );
}
