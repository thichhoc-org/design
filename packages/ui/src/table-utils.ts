/*
 * Pure helpers of the Table: client-side sorting and filtering for apps whose rows are all in memory, the string
 * templates, and the row window of virtual scrolling. Spec: docs/components/table.md.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

import type { Locale } from "./strings.js";

/** One sort key. A table sorted by several keys lists them in priority order. */
export interface TableSort {
  key: string;
  direction: "asc" | "desc";
}

/** What sorting and filtering need from a column: its key and how to read a row's plain value. */
export interface TableValueColumn<T> {
  key: string;
  value?: (row: T) => TableCellValue;
}

/** A cell's plain value: what sorts, filters, fills a card line and names a row. */
export type TableCellValue = string | number | boolean | Date | null | undefined;

/** The plain value of `row` in `column`: `column.value(row)`, else `row[column.key]`. */
export function cellValue<T>(row: T, column: TableValueColumn<T>): TableCellValue {
  if (column.value) return column.value(row);
  return (row as Record<string, unknown>)[column.key] as TableCellValue;
}

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });

function compare(a: TableCellValue, b: TableCellValue): number {
  // Empty values sort last ascending and first descending: a plain reverse, predictable.
  if (a === b) return 0;
  if (a === null || a === undefined || a === "") return 1;
  if (b === null || b === undefined || b === "") return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return a === b ? 0 : a ? 1 : -1;
  return collator.compare(String(a), String(b));
}

/**
 * `rows` sorted by `sort` (stable; the first key wins, the next breaks ties), for apps that hold every row. A table
 * with server data sorts on the server instead and never calls this. Vietnamese collation, numbers in text compared
 * as numbers ("Lớp 9" before "Lớp 10").
 */
export function sortRows<T>(rows: readonly T[], sort: readonly TableSort[], columns: readonly TableValueColumn<T>[]): T[] {
  const keys = sort
    .map((s) => ({ column: columns.find((c) => c.key === s.key), sign: s.direction === "desc" ? -1 : 1 }))
    .filter((k): k is { column: TableValueColumn<T>; sign: 1 | -1 } => k.column !== undefined);
  if (keys.length === 0) return [...rows];
  return rows
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      for (const { column, sign } of keys) {
        const d = compare(cellValue(x.row, column), cellValue(y.row, column));
        if (d !== 0) return d * sign;
      }
      return x.index - y.index;
    })
    .map((e) => e.row);
}

/**
 * `rows` kept by `filters` (column key → accepted values; an empty list accepts all) and `query` (case- and
 * accent-insensitive, against every column's plain value) — the client-side counterpart of `sortRows`.
 */
export function filterRows<T>(
  rows: readonly T[],
  filters: Readonly<Record<string, readonly string[]>>,
  columns: readonly TableValueColumn<T>[],
  query = "",
): T[] {
  const active = Object.entries(filters)
    .filter(([, values]) => values.length > 0)
    .map(([key, values]) => ({ column: columns.find((c) => c.key === key), values: new Set(values) }))
    .filter((f): f is { column: TableValueColumn<T>; values: Set<string> } => f.column !== undefined);
  const needle = fold(query.trim());
  return rows.filter(
    (row) =>
      active.every(({ column, values }) => values.has(String(cellValue(row, column) ?? ""))) &&
      (needle === "" || columns.some((c) => fold(String(cellValue(row, c) ?? "")).includes(needle))),
  );
}

/** Lower case without tone marks, so "nguyen" finds "Nguyễn" (đ folds to d). */
function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

/** Fills `{name}` slots of a built-in string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, name: string) => (name in values ? String(values[name]) : all));
}

/** A count in the locale's grouping ("10.000" in Vietnamese, "10,000" in English). */
export function formatCount(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(n);
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface RowWindow {
  /** First rendered index. */
  start: number;
  /** One past the last rendered index. */
  end: number;
  /** Space above the first rendered item, px. */
  before: number;
  /** Space below the last rendered item, px. */
  after: number;
  /** Measured height of one item, px. */
  itemHeight: number;
  /** Scroll so item `index` is fully in view. */
  scrollToIndex: (index: number) => void;
  /** Ref callback for one rendered item: measures the real item height (text size, density). */
  measure: (el: HTMLElement | null) => void;
}

/**
 * Virtual scrolling of `count` items of one fixed height inside the scroll container `ref`: only the items in view
 * (plus `overscan` on each side) are rendered. `offset` is the height of what scrolls above the first item (a sticky
 * header). `estimate` is the item height before one is measured. Disabled, it renders everything.
 */
export function useRowWindow({
  count,
  estimate,
  ref,
  enabled,
  offset = 0,
  overscan = 8,
  fallbackHeight,
}: {
  count: number;
  estimate: number;
  ref: RefObject<HTMLElement | null>;
  enabled: boolean;
  offset?: number;
  overscan?: number;
  /** Viewport height before the container is measured (server render, jsdom). */
  fallbackHeight: number;
}): RowWindow {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(fallbackHeight);
  const [itemHeight, setItemHeight] = useState(estimate);
  const frame = useRef(0);

  useEffect(() => setItemHeight(estimate), [estimate]);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const read = () => {
      if (el.clientHeight > 0) setViewport(el.clientHeight);
    };
    read();
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setScrollTop(el.scrollTop));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
    observer?.observe(el);
    return () => {
      cancelAnimationFrame(frame.current);
      el.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, [enabled, ref]);

  const measure = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const h = el.getBoundingClientRect().height;
    if (h > 0) setItemHeight((prev) => (Math.abs(prev - h) > 0.5 ? h : prev));
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const el = ref.current;
      if (!el) return;
      const top = offset + index * itemHeight;
      const bottom = top + itemHeight;
      // The sticky header covers `offset` px at the top of the viewport.
      if (top - offset < el.scrollTop) el.scrollTop = top - offset;
      else if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;
      setScrollTop(el.scrollTop);
    },
    [ref, offset, itemHeight],
  );

  if (!enabled) return { start: 0, end: count, before: 0, after: 0, itemHeight, scrollToIndex, measure };
  const first = Math.floor(Math.max(0, scrollTop - offset) / itemHeight);
  const visible = Math.ceil(viewport / itemHeight) + 1;
  const start = Math.max(0, first - overscan);
  const end = Math.min(count, first + visible + overscan);
  return {
    start,
    end,
    before: start * itemHeight,
    after: (count - end) * itemHeight,
    itemHeight,
    scrollToIndex,
    measure,
  };
}
