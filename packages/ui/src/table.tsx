"use client";

import { Menu } from "@base-ui/react/menu";
import { tokens } from "@thichhoc-org/tokens";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  type ReactNode,
} from "react";

import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { focusRing, focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { EmptyState } from "./empty-state.js";
import { iconButtonClass } from "./icon-button.js";
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FilterIcon,
  MinusIcon,
  SearchIcon,
} from "./icons.js";
import { Select } from "./select.js";
import { Skeleton } from "./skeleton.js";
import { Spinner } from "./spinner.js";
import { TextField } from "./text-field.js";
import { useTheme, type Density } from "./theme-provider.js";
import {
  cellValue,
  fill,
  formatCount,
  useRowWindow,
  type TableCellValue,
  type TableSort,
  type TableValueColumn,
} from "./table-utils.js";
import { VisuallyHidden } from "./utilities.js";

export type { TableCellValue, TableSort } from "./table-utils.js";

/** Horizontal alignment of a column's header and cells. */
export type TableAlign = "start" | "center" | "end";

/** `auto`: cards below `sm` (phones), a table from `sm`. `table` / `cards` force one. */
export type TableLayout = "auto" | "table" | "cards";

export interface TableFilterOption {
  value: string;
  label: string;
}

/** A column's filter menu. The chosen values go to `filters[column.key]`; the app filters the rows. */
export interface TableFilter {
  options: readonly TableFilterOption[];
  /** Tick several values (default) or choose one. */
  multiple?: boolean;
}

export interface TableColumn<T> extends TableValueColumn<T> {
  /** Unique; also the key of `sort`, `filters` and `summary`. */
  key: string;
  /** Header text; also the label of the column's line on a card. */
  header: string;
  /** Columns next to each other with the same `group` share a second header row above them. */
  group?: string;
  /** The plain value (sorting helpers, the default cell, the card line, the row's name). Default `row[key]`. */
  value?: (row: T) => TableCellValue;
  /** Render slot for the cell; default the plain value as text. */
  cell?: (row: T, index: number) => ReactNode;
  /** A number: aligned to the end, in tabular figures (the mono face; Be Vietnam Pro has no `tnum`). */
  numeric?: boolean;
  /** Default `end` for numeric columns, else `start`. */
  align?: TableAlign;
  /** Width in px. Fixed columns after the first need one to place the next. */
  width?: number;
  /** The narrowest a resize may make it, px (default 64). */
  minWidth?: number;
  /** One line, cut with "…" (the whole text in a tooltip). Always on in virtual mode. */
  ellipsis?: boolean;
  /** The header is a button that cycles ascending → descending → unsorted. */
  sortable?: boolean;
  filter?: TableFilter;
  /** Stays in view while the table scrolls sideways: at the `start` or `end` edge. */
  fixed?: "start" | "end";
  /** A handle on the header's end edge drags (or arrow keys step) the width. */
  resizable?: boolean;
  /** On cards: `title` heads the card (default: the first column), `hidden` is left out, `field` is a label: value line. */
  card?: "title" | "field" | "hidden";
}

export interface TableSelection<T> {
  /** `checkbox` (default): any number of rows. `radio`: one. */
  mode?: "checkbox" | "radio";
  /** Keys (`rowKey`) of the ticked rows. */
  selected: readonly string[];
  onSelectedChange: (keys: string[]) => void;
  /**
   * Every row of the query is selected, including rows on other pages or not loaded. Offered once a whole page is
   * ticked and `page.total` is larger than the page; the app acts on "all" itself.
   */
  all?: boolean;
  onAllChange?: (all: boolean) => void;
  /** Rows that cannot be selected (their box is disabled). */
  disabled?: (row: T) => boolean;
}

export interface TableExpandable<T> {
  /** The detail shown under an expanded row. */
  render: (row: T) => ReactNode;
  /** Keys of the expanded rows. */
  expanded: readonly string[];
  onExpandedChange: (keys: string[]) => void;
  /** Rows without details (no toggle). */
  canExpand?: (row: T) => boolean;
}

/** The page the table shows, when the app pages its data. Data stays in the app: `rows` is this page. */
export interface TablePage {
  /** 1-based. */
  page: number;
  pageSize: number;
  /** Rows of the whole query. */
  total: number;
  onPageChange: (page: number) => void;
}

export interface TableProps<T> {
  /** Accessible name of the table (and of the card list). */
  label: string;
  /** A visible caption above the table. */
  caption?: ReactNode;
  columns: readonly TableColumn<T>[];
  /** The rows to show: this page, or every row in virtual mode. Sort, filter and page them in the app. */
  rows: readonly T[];
  /** A stable, unique key per row. */
  rowKey: (row: T) => string;
  /** Controlled sort keys, first = primary. */
  sort?: readonly TableSort[];
  onSortChange?: (sort: TableSort[]) => void;
  /** A click adds the column as a further key instead of replacing the sort. */
  multiSort?: boolean;
  /** Controlled filter values per column key. */
  filters?: Readonly<Record<string, readonly string[]>>;
  onFiltersChange?: (filters: Record<string, string[]>) => void;
  /** A search field above the table. Controlled; the app filters. */
  search?: { value: string; onValueChange: (value: string) => void; label?: string; placeholder?: string };
  /** More controls beside the search (an export button…). */
  toolbar?: ReactNode;
  selection?: TableSelection<T>;
  expandable?: TableExpandable<T>;
  /** Per-row actions (IconButtons, a menu) in a last column that stays in view. */
  rowActions?: (row: T) => ReactNode;
  /** Width of the actions column, px (default 2 × hit). */
  actionsWidth?: number;
  /** Enter on a focused row, or a click on it outside its controls (open the record). */
  onRowActivate?: (row: T) => void;
  /** A summary row (totals) at the foot: column key → content. */
  summary?: Partial<Record<string, ReactNode>>;
  /** Busy: skeleton rows when there are none yet, else a spinner while the rows stay. */
  loading?: boolean;
  /** The data failed to load: replaces the rows with the error state; `true` or a message. */
  error?: ReactNode;
  /** A "Thử lại" button in the error state. */
  onRetry?: () => void;
  /** Replaces the default empty state. */
  empty?: ReactNode;
  /** The page shown; prints "21–40 trong 532" and numbers rows across pages for screen readers. */
  page?: TablePage;
  /** The footer's pager, e.g. a Pagination wired to `page`. A function receives `page`. */
  pagination?: ReactNode | ((page: TablePage) => ReactNode);
  layout?: TableLayout;
  /** Override the theme's density for this table. */
  density?: Density;
  /** Scroll inside this height with the header (and summary) fixed. Required for `virtual`. */
  maxHeight?: number | string;
  /** Render only the rows in view: for thousands of rows. Rows have one fixed height; no expandable rows. */
  virtual?: boolean;
  /** Layout only. */
  className?: string;
}

type Strings = ReturnType<typeof useTheme>["strings"];

const unit = tokens.space.unit;
/** Width a widthless column counts for in a fixed layout, and the default resize minimum. */
const DEFAULT_WIDTH = unit * 40;
const DEFAULT_MIN = unit * 16;
/** One arrow-key step of a resize handle. */
const RESIZE_STEP = unit * 4;

const alignClass: Record<TableAlign, string> = { start: "text-start", center: "text-center", end: "text-end" };
const justifyClass: Record<TableAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end" };

const textOf = (v: TableCellValue): string =>
  v === null || v === undefined ? "" : v instanceof Date ? v.toLocaleDateString("vi-VN") : String(v);

const interactive = "a,button,input,label,select,textarea,summary,[role=menuitem],[role=separator]";

function nextSort(sort: readonly TableSort[], key: string, multi: boolean): TableSort[] {
  const current = sort.find((s) => s.key === key);
  const next = !current ? "asc" : current.direction === "asc" ? "desc" : null;
  if (!multi) return next ? [{ key, direction: next }] : [];
  if (!current) return [...sort, { key, direction: "asc" }];
  return next ? sort.map((s) => (s.key === key ? { key, direction: next } : s)) : sort.filter((s) => s.key !== key);
}

/**
 * A data table: sortable, filterable and selectable, with expandable rows, fixed header and columns, resizable
 * columns and virtual scrolling; rows become label: value cards on phones. Every piece of state that touches the
 * data (sort, filters, search, page, selection, expansion) is controlled: the app owns the rows.
 * Spec: docs/components/table.md.
 */
export function Table<T>(props: TableProps<T>) {
  const {
    label,
    columns,
    rows,
    rowKey,
    sort = [],
    onSortChange,
    multiSort = false,
    filters = {},
    onFiltersChange,
    search,
    toolbar,
    selection,
    page,
    pagination,
    layout = "auto",
    density,
    loading = false,
    className,
  } = props;
  const theme = useTheme();
  const t = theme.strings;
  const id = useId();

  const selectable = selection ? rows.filter((r) => !selection.disabled?.(r)) : [];
  const pageKeys = selectable.map(rowKey);
  const selectedSet = new Set(selection?.selected ?? []);
  const checkboxMode = selection !== undefined && selection.mode !== "radio";
  const allOnPage = pageKeys.length > 0 && pageKeys.every((k) => selectedSet.has(k));
  const someOnPage = pageKeys.some((k) => selectedSet.has(k));

  const selectPage = (on: boolean) => {
    if (!selection) return;
    if (!on && selection.all) selection.onAllChange?.(false);
    const rest = selection.selected.filter((k) => !pageKeys.includes(k));
    selection.onSelectedChange(on ? [...rest, ...pageKeys] : rest);
  };

  const total = page?.total;
  const offerAll =
    checkboxMode && selection?.onAllChange !== undefined && total !== undefined && total > rows.length;
  const banner =
    offerAll && selection?.all
      ? { text: fill(t.tableSelectedAll, { total: formatCount(total, theme.locale) }), action: t.tableClearSelection, run: () => selectPage(false) }
      : offerAll && allOnPage
        ? {
            text: fill(t.tableSelectedPage, { count: formatCount(pageKeys.length, theme.locale) }),
            action: fill(t.tableSelectAll, { total: formatCount(total, theme.locale) }),
            run: () => selection?.onAllChange?.(true),
          }
        : null;

  const setFilter = (key: string, values: string[]) => onFiltersChange?.({ ...filters, [key]: values } as Record<string, string[]>);
  const shared: Shared<T> = {
    ...props,
    sort,
    filters,
    multiSort,
    t,
    id,
    selectedSet,
    allSelected: !!selection?.all,
    headerBox: {
      checked: !!selection?.all || allOnPage,
      indeterminate: !selection?.all && !allOnPage && someOnPage,
      disabled: pageKeys.length === 0,
      onChange: selectPage,
    },
    setFilter,
    density: density ?? theme.density,
    toggleRow: (row, on) => {
      if (!selection) return;
      const key = rowKey(row);
      if (selection.mode === "radio") return selection.onSelectedChange([key]);
      if (selection.all) {
        selection.onAllChange?.(false);
        return selection.onSelectedChange(pageKeys.filter((k) => k !== key));
      }
      selection.onSelectedChange(on ? [...selection.selected, key] : selection.selected.filter((k) => k !== key));
    },
    toggleExpanded: (row, open) => {
      const ex = props.expandable;
      if (!ex || ex.canExpand?.(row) === false) return;
      const key = rowKey(row);
      const isOpen = ex.expanded.includes(key);
      if (open === isOpen) return;
      ex.onExpandedChange(open ? [...ex.expanded, key] : ex.expanded.filter((k) => k !== key));
    },
    cycleSort: (key) => onSortChange?.(nextSort(sort, key, multiSort)),
  };

  const range =
    page && page.total > 0 && rows.length > 0
      ? fill(t.tableRange, {
          from: formatCount((page.page - 1) * page.pageSize + 1, theme.locale),
          to: formatCount((page.page - 1) * page.pageSize + rows.length, theme.locale),
          total: formatCount(page.total, theme.locale),
        })
      : null;
  const pager = typeof pagination === "function" ? (page ? pagination(page) : null) : pagination;
  const busyWithRows = loading && rows.length > 0;

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)} data-density={density}>
      {(search || toolbar || busyWithRows) && (
        <div className="flex flex-wrap items-end gap-3">
          {search && (
            <TextField
              type="text"
              role="searchbox"
              label={search.label ?? t.tableSearch}
              placeholder={search.placeholder}
              value={search.value}
              onValueChange={search.onValueChange}
              prefix={<SearchIcon aria-hidden />}
              className="min-w-0 flex-1 basis-60"
            />
          )}
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
          {busyWithRows && <Spinner className="ms-auto self-center text-accent" />}
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {banner && (
          <div className="flex flex-wrap items-center gap-x-3 rounded-md bg-accent-soft px-3 text-small text-ink">
            <span className="py-2">{banner.text}</span>
            <button
              type="button"
              onClick={banner.run}
              className={cn("min-h-hit cursor-pointer rounded-sm text-label text-accent underline-offset-2 hover:underline", focusRing)}
            >
              {banner.action}
            </button>
          </div>
        )}
      </div>
      {layout !== "cards" && (
        <div className={cn(layout === "auto" && "max-sm:hidden")}>
          <TableView {...shared} />
        </div>
      )}
      {layout !== "table" && (
        <div className={cn(layout === "auto" && "sm:hidden")}>
          <CardsView {...shared} />
        </div>
      )}
      {(range || pager) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {range && <span className="text-small text-ink-faint">{range}</span>}
          {pager && <div className="ms-auto">{pager}</div>}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Shared state handed to both views
   ============================================================ */

interface Shared<T> extends Omit<TableProps<T>, "sort" | "filters" | "density"> {
  sort: readonly TableSort[];
  filters: Readonly<Record<string, readonly string[]>>;
  multiSort: boolean;
  t: Strings;
  id: string;
  selectedSet: Set<string>;
  allSelected: boolean;
  headerBox: { checked: boolean; indeterminate: boolean; disabled: boolean; onChange: (on: boolean) => void };
  setFilter: (key: string, values: string[]) => void;
  toggleRow: (row: T, on: boolean) => void;
  toggleExpanded: (row: T, open: boolean) => void;
  cycleSort: (key: string) => void;
  density: Density;
}

/** The column that names a row (card title, row header, "Chọn {row}"). */
function titleColumn<T>(columns: readonly TableColumn<T>[]): TableColumn<T> | undefined {
  return columns.find((c) => c.card === "title") ?? columns.find((c) => c.card !== "hidden") ?? columns[0];
}

function cellContent<T>(column: TableColumn<T>, row: T, index: number): ReactNode {
  return column.cell ? column.cell(row, index) : textOf(cellValue(row, column));
}

/**
 * Row keyboard navigation shared by the table rows and the cards: one row is in the tab order (roving tabindex);
 * ↑ ↓ Home End PageUp PageDown move, Space selects, Enter activates, → ← expand and collapse.
 */
function useRowNav<T>(s: Shared<T>, win: { scrollToIndex: (i: number) => void }, container: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(0);
  const pending = useRef<number | null>(null);
  const count = s.rows.length;
  const current = Math.min(active, Math.max(0, count - 1));

  useEffect(() => {
    if (pending.current === null) return;
    const el = container.current?.querySelector<HTMLElement>(`[data-row-index="${pending.current}"]`);
    if (el) {
      el.focus({ preventScroll: !!s.virtual });
      pending.current = null;
    }
  });

  const go = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    setActive(next);
    pending.current = next;
    if (s.virtual) win.scrollToIndex(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>, index: number, row: T) => {
    if (e.target !== e.currentTarget) return;
    const pageStep = 10;
    const open = s.expandable?.expanded.includes(s.rowKey(row)) ?? false;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const key = rtl && (e.key === "ArrowLeft" || e.key === "ArrowRight") ? (e.key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft") : e.key;
    switch (key) {
      case "ArrowDown":
        go(index + 1);
        break;
      case "ArrowUp":
        go(index - 1);
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(count - 1);
        break;
      case "PageDown":
        go(index + pageStep);
        break;
      case "PageUp":
        go(index - pageStep);
        break;
      case " ":
        if (!s.selection || s.selection.disabled?.(row)) return;
        s.toggleRow(row, !(s.allSelected || s.selectedSet.has(s.rowKey(row))));
        break;
      case "Enter":
        if (!s.onRowActivate) return;
        s.onRowActivate(row);
        break;
      case "ArrowRight":
        if (!s.expandable || s.virtual || open) return;
        s.toggleExpanded(row, true);
        break;
      case "ArrowLeft":
        if (!s.expandable || s.virtual || !open) return;
        s.toggleExpanded(row, false);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const rowProps = (index: number, row: T) => ({
    "data-row-index": index,
    tabIndex: index === current ? 0 : -1,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => onKeyDown(e, index, row),
    onFocus: () => setActive(index),
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (!s.onRowActivate || (e.target as HTMLElement).closest(interactive)) return;
      s.onRowActivate(row);
    },
  });
  return rowProps;
}

/** The row-height token for the density, px: the first guess before a row is measured. */
function rowEstimate(density: Density): number {
  return density === "compact" ? tokens.density.compact.size.row : tokens.size.row;
}

/* ============================================================
   Table view
   ============================================================ */

function TableView<T>(s: Shared<T>) {
  const { columns, rows, rowKey, selection, expandable, rowActions, summary, t, virtual = false } = s;
  const scroller = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLTableSectionElement>(null);
  const [headHeight, setHeadHeight] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});

  useLayoutEffect(() => {
    if (head.current) setHeadHeight(head.current.offsetHeight);
  }, [columns]);

  const win = useRowWindow({
    count: rows.length,
    estimate: rowEstimate(s.density),
    ref: scroller,
    enabled: virtual,
    offset: headHeight,
    fallbackHeight: typeof s.maxHeight === "number" ? s.maxHeight : rowEstimate(s.density) * 10,
  });
  const rowProps = useRowNav(s, win, scroller);

  const leaves = columns;
  const hasGroups = leaves.some((c) => c.group);
  const headerRows = hasGroups ? 2 : 1;
  const specials = (selection ? 1 : 0) + (expandable && !virtual ? 1 : 0);
  const anyStart = leaves.some((c) => c.fixed === "start");
  const width = (c: TableColumn<T>) => widths[c.key] ?? c.width;
  const fixedLayout = virtual || leaves.some((c) => c.width !== undefined || c.resizable) || Object.keys(widths).length > 0;
  const actionsWidth = s.actionsWidth ?? tokens.size.hit * 2;
  const title = titleColumn(leaves);
  const colCount = specials + leaves.length + (rowActions ? 1 : 0);

  // Sticky offsets: specials first (each one `hit` wide), then the start-fixed columns in order; end-fixed columns
  // count back from the actions column.
  const offsets = new Map<string, string>();
  {
    let px = 0;
    for (const c of leaves) {
      if (c.fixed !== "start") continue;
      offsets.set(c.key, `calc(var(--hit) * ${specials} + ${px}px)`);
      px += width(c) ?? 0;
    }
    px = rowActions ? actionsWidth : 0;
    for (const c of [...leaves].reverse()) {
      if (c.fixed !== "end") continue;
      offsets.set(c.key, `${px}px`);
      px += width(c) ?? 0;
    }
  }
  const lastStart = [...leaves].reverse().find((c) => c.fixed === "start")?.key;
  const firstEnd = leaves.find((c) => c.fixed === "end")?.key;
  const stickyStyle = (c: TableColumn<T>): CSSProperties | undefined =>
    c.fixed === "start"
      ? { position: "sticky", insetInlineStart: offsets.get(c.key) }
      : c.fixed === "end"
        ? { position: "sticky", insetInlineEnd: offsets.get(c.key) }
        : undefined;
  const stickyEdge = (c: TableColumn<T>) =>
    cn(c.fixed && "z-10", c.key === lastStart && "border-e border-e-rule", c.key === firstEnd && "border-s border-s-rule");
  const specialStyle = (i: number): CSSProperties | undefined =>
    anyStart ? { position: "sticky", insetInlineStart: `calc(var(--hit) * ${i})` } : undefined;

  const minWidth = fixedLayout
    ? `calc(var(--hit) * ${specials} + ${leaves.reduce((sum, c) => sum + (width(c) ?? c.minWidth ?? DEFAULT_WIDTH), 0) + (rowActions ? actionsWidth : 0)}px)`
    : undefined;

  const primary = s.sort[0];
  const rowIndexBase = s.page ? (s.page.page - 1) * s.page.pageSize : 0;
  const numbered = virtual || s.page !== undefined;
  const rowCount = (s.page?.total ?? rows.length) + headerRows + (summary ? 1 : 0);

  const headCell = (c: TableColumn<T>, rowSpan?: number) => (
    <HeaderCell
      key={c.key}
      s={s}
      column={c}
      rowSpan={rowSpan}
      ariaSort={primary?.key === c.key ? (primary.direction === "asc" ? "ascending" : "descending") : c.sortable ? "none" : undefined}
      style={stickyStyle(c)}
      className={stickyEdge(c)}
      width={width(c)}
      onResize={(w) => setWidths((prev) => ({ ...prev, [c.key]: w }))}
    />
  );

  const thBase = "h-hit border-b border-rule bg-paper-shade px-3 text-label whitespace-nowrap text-ink";
  const specialTh = (i: number, content: ReactNode) => (
    <th
      key={`special-${i}`}
      scope="col"
      rowSpan={headerRows}
      style={specialStyle(i)}
      className={cn(thBase, "w-hit p-0", anyStart && "z-10")}
    >
      {content}
    </th>
  );

  const headerSpecials = [
    selection &&
      specialTh(
        0,
        selection.mode === "radio" ? (
          <VisuallyHidden>{fill(t.tableSelectRow, { row: "" }).trim()}</VisuallyHidden>
        ) : (
          <SelectBox type="checkbox" label={t.tableSelectPage} {...s.headerBox} />
        ),
      ),
    expandable && !virtual && specialTh(selection ? 1 : 0, <VisuallyHidden>{fill(t.tableRowDetails, { row: "" }).replace(/[:\s]+$/, "")}</VisuallyHidden>),
  ];
  const actionsTh = rowActions && (
    <th
      scope="col"
      rowSpan={headerRows}
      style={{ position: "sticky", insetInlineEnd: 0, width: actionsWidth }}
      className={cn(thBase, "z-10")}
    >
      <VisuallyHidden>{t.tableActions}</VisuallyHidden>
    </th>
  );

  const firstRow: ReactNode[] = [];
  const secondRow: ReactNode[] = [];
  for (let i = 0; i < leaves.length; i++) {
    const c = leaves[i]!;
    if (!c.group) {
      firstRow.push(headCell(c, headerRows));
      continue;
    }
    let span = 1;
    while (leaves[i + span]?.group === c.group) span++;
    const members = leaves.slice(i, i + span);
    firstRow.push(
      <th
        key={`group-${c.key}`}
        scope="colgroup"
        colSpan={span}
        style={members.every((m) => m.fixed === "start") ? stickyStyle(c) : undefined}
        className={cn(thBase, "text-center", members.every((m) => m.fixed === "start") && "z-10")}
      >
        {c.group}
      </th>,
    );
    for (const m of members) secondRow.push(headCell(m));
    i += span - 1;
  }

  const body: ReactNode[] = [];
  const showError = !!s.error;
  const showSkeleton = !showError && s.loading && rows.length === 0;
  const showEmpty = !showError && !s.loading && rows.length === 0;
  if (showError || showEmpty) {
    body.push(
      <tr key="state">
        <td colSpan={colCount} className="p-0">
          <StateBlock s={s} />
        </td>
      </tr>,
    );
  } else if (showSkeleton) {
    for (let i = 0; i < 5; i++) {
      body.push(
        <tr key={`skeleton-${i}`} aria-hidden>
          {Array.from({ length: colCount }, (_, j) => (
            <td key={j} className="h-row border-b border-rule px-3">
              <Skeleton className={j === 0 ? "w-full" : "w-2/3"} />
            </td>
          ))}
        </tr>,
      );
    }
  } else {
    if (win.before > 0) body.push(<tr key="before" aria-hidden style={{ height: win.before }} />);
    for (let index = win.start; index < win.end; index++) {
      const row = rows[index]!;
      const key = rowKey(row);
      const selected = s.allSelected || s.selectedSet.has(key);
      const disabled = selection?.disabled?.(row) ?? false;
      const canExpand = expandable && !virtual && expandable.canExpand?.(row) !== false;
      const open = canExpand && expandable.expanded.includes(key);
      const name = title ? textOf(cellValue(row, title)) : String(index + 1);
      const detailId = `${s.id}-detail-${key}`;
      const bg = selected ? "bg-accent-soft" : "bg-paper-card group-hover/row:bg-paper-shade";
      const td = "h-row border-b border-rule px-3 py-2 align-middle";
      body.push(
        <tr
          key={key}
          ref={index === win.start ? win.measure : undefined}
          aria-rowindex={numbered ? headerRows + rowIndexBase + index + 1 : undefined}
          aria-selected={selection ? selected : undefined}
          className={cn("group/row", focusRingInset, s.onRowActivate && "cursor-pointer")}
          {...rowProps(index, row)}
        >
          {selection && (
            <td style={specialStyle(0)} className={cn(td, bg, "w-hit p-0", anyStart && "z-10")}>
              <SelectBox
                type={selection.mode === "radio" ? "radio" : "checkbox"}
                name={`${s.id}-pick`}
                label={fill(t.tableSelectRow, { row: name })}
                checked={selected}
                disabled={disabled}
                onChange={(on) => s.toggleRow(row, on)}
              />
            </td>
          )}
          {expandable && !virtual && (
            <td style={specialStyle(selection ? 1 : 0)} className={cn(td, bg, "w-hit p-0 text-center", anyStart && "z-10")}>
              {canExpand && (
                <ExpandButton open={!!open} controls={detailId} label={fill(t.tableRowDetails, { row: name })} onToggle={() => s.toggleExpanded(row, !open)} />
              )}
            </td>
          )}
          {leaves.map((c) => {
            const align = c.align ?? (c.numeric ? "end" : "start");
            const content = cellContent(c, row, index);
            const cut = c.ellipsis || virtual;
            const Cell = c === title ? "th" : "td";
            return (
              <Cell
                key={c.key}
                scope={c === title ? "row" : undefined}
                style={stickyStyle(c)}
                className={cn(
                  td,
                  bg,
                  alignClass[align],
                  c === title ? "font-normal text-ink" : undefined,
                  c.numeric && "font-mono tabular-nums",
                  cut && !fixedLayout && "max-w-64",
                  stickyEdge(c),
                )}
              >
                {cut ? (
                  <div className="truncate" title={textOf(cellValue(row, c)) || undefined}>
                    {content}
                  </div>
                ) : (
                  content
                )}
              </Cell>
            );
          })}
          {rowActions && (
            <td style={{ position: "sticky", insetInlineEnd: 0 }} className={cn(td, bg, "z-10 py-0 text-end whitespace-nowrap")}>
              <div className="inline-flex items-center justify-end gap-1">{rowActions(row)}</div>
            </td>
          )}
        </tr>,
      );
      if (open) {
        body.push(
          <tr key={`${key}-detail`} id={detailId}>
            <td colSpan={colCount} className="border-b border-rule bg-paper-shade px-4 py-3 text-ink-soft">
              {expandable.render(row)}
            </td>
          </tr>,
        );
      }
    }
    if (win.after > 0) body.push(<tr key="after" aria-hidden style={{ height: win.after }} />);
  }

  return (
    <div
      ref={scroller}
      className="relative overflow-auto overscroll-contain rounded-lg border border-rule bg-paper-card"
      style={{ maxHeight: s.maxHeight }}
    >
      <table
        aria-label={s.label}
        aria-rowcount={numbered ? rowCount : undefined}
        aria-busy={s.loading || undefined}
        className="w-full border-separate border-spacing-0 text-body text-ink-soft"
        style={{ tableLayout: fixedLayout ? "fixed" : "auto", minWidth }}
      >
        {s.caption && <caption className="caption-top px-3 py-2 text-start text-label text-ink">{s.caption}</caption>}
        {fixedLayout && (
          <colgroup>
            {Array.from({ length: specials }, (_, i) => (
              <col key={i} className="w-hit" />
            ))}
            {leaves.map((c) => (
              <col key={c.key} style={{ width: width(c) }} />
            ))}
            {rowActions && <col style={{ width: actionsWidth }} />}
          </colgroup>
        )}
        <thead ref={head} className="sticky top-0 z-20">
          <tr aria-rowindex={numbered ? 1 : undefined}>
            {headerSpecials}
            {firstRow}
            {actionsTh}
          </tr>
          {hasGroups && <tr aria-rowindex={numbered ? 2 : undefined}>{secondRow}</tr>}
        </thead>
        <tbody className="[&>tr:last-child>*]:border-b-0">{body}</tbody>
        {summary && rows.length > 0 && !showError && (
          <tfoot className="sticky bottom-0 z-20">
            <tr aria-rowindex={numbered ? rowCount : undefined}>
              {Array.from({ length: specials }, (_, i) => (
                <td key={i} style={specialStyle(i)} className="border-t border-rule-strong bg-paper-shade" />
              ))}
              {leaves.map((c) => {
                const Cell = c === title ? "th" : "td";
                return (
                  <Cell
                    key={c.key}
                    scope={c === title ? "row" : undefined}
                    style={stickyStyle(c)}
                    className={cn(
                      "h-row border-t border-rule-strong bg-paper-shade px-3 py-2 font-semibold text-ink",
                      alignClass[c.align ?? (c.numeric ? "end" : "start")],
                      c.numeric && "font-mono tabular-nums",
                      stickyEdge(c),
                    )}
                  >
                    {summary[c.key]}
                  </Cell>
                );
              })}
              {rowActions && <td style={{ position: "sticky", insetInlineEnd: 0 }} className="z-10 border-t border-rule-strong bg-paper-shade" />}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function HeaderCell<T>({
  s,
  column: c,
  rowSpan,
  ariaSort,
  style,
  className,
  width,
  onResize,
}: {
  s: Shared<T>;
  column: TableColumn<T>;
  rowSpan?: number;
  ariaSort?: "ascending" | "descending" | "none";
  style?: CSSProperties;
  className?: string;
  width?: number;
  onResize: (width: number) => void;
}) {
  const t = s.t;
  const ref = useRef<HTMLTableCellElement>(null);
  const align = c.align ?? (c.numeric ? "end" : "start");
  const position = s.sort.findIndex((x) => x.key === c.key);
  const direction = position >= 0 ? s.sort[position]!.direction : undefined;
  const Glyph = direction === "asc" ? ArrowUpIcon : direction === "desc" ? ArrowDownIcon : ArrowUpDownIcon;
  const min = c.minWidth ?? DEFAULT_MIN;

  const resizeTo = (w: number) => onResize(Math.max(min, Math.round(w)));
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const th = ref.current;
    if (!th) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const start = th.getBoundingClientRect().width;
    const x0 = e.clientX;
    const sign = getComputedStyle(th).direction === "rtl" ? -1 : 1;
    const move = (ev: globalThis.PointerEvent) => resizeTo(start + (ev.clientX - x0) * sign);
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };
  const onResizeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = width ?? ref.current?.getBoundingClientRect().width ?? min;
    const rtl = ref.current ? getComputedStyle(ref.current).direction === "rtl" : false;
    const grow = rtl ? "ArrowLeft" : "ArrowRight";
    const shrink = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === grow) resizeTo(current + RESIZE_STEP);
    else if (e.key === shrink) resizeTo(current - RESIZE_STEP);
    else if (e.key === "Home") resizeTo(min);
    else return;
    e.preventDefault();
  };

  return (
    <th
      ref={ref}
      scope="col"
      rowSpan={rowSpan}
      aria-sort={ariaSort}
      style={style}
      className={cn(
        "relative h-hit border-b border-rule bg-paper-shade px-3 text-label whitespace-nowrap text-ink",
        alignClass[align],
        className,
      )}
    >
      <div className={cn("flex min-w-0 items-center gap-1", justifyClass[align])}>
        {c.sortable ? (
          <button
            type="button"
            onClick={() => s.cycleSort(c.key)}
            className={cn(
              "-mx-1.5 inline-flex min-h-hit min-w-0 cursor-pointer items-center gap-1 rounded-sm px-1.5 hover:text-accent",
              transitionColors,
              focusRing,
              direction && "text-accent",
            )}
          >
            <span className={cn("min-w-0", (c.ellipsis || s.virtual) && "truncate")}>{c.header}</span>
            <Glyph aria-hidden className={cn("size-icon-sm shrink-0", !direction && "text-ink-faint")} />
            {position > 0 && (
              <>
                <span aria-hidden className="text-caption">
                  {position + 1}
                </span>
                <VisuallyHidden>, {direction === "asc" ? t.tableSortAscending : t.tableSortDescending}</VisuallyHidden>
              </>
            )}
          </button>
        ) : (
          <span className={cn("min-w-0", (c.ellipsis || s.virtual) && "truncate")}>{c.header}</span>
        )}
        {c.filter && (
          <FilterMenu
            column={c}
            filter={c.filter}
            values={s.filters[c.key] ?? []}
            onChange={(v) => s.setFilter(c.key, v)}
            t={t}
          />
        )}
      </div>
      {c.resizable && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={fill(t.tableResize, { column: c.header })}
          aria-valuenow={Math.round(width ?? 0) || undefined}
          aria-valuemin={min}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onKeyDown={onResizeKey}
          className={cn(
            "group/resize absolute inset-y-0 end-0 z-10 flex w-3 cursor-col-resize touch-none justify-center outline-none",
            "focus-visible:bg-accent-soft",
          )}
        >
          <span className="w-0.5 bg-rule group-hover/resize:bg-accent group-focus-visible/resize:bg-accent" />
        </div>
      )}
    </th>
  );
}

function FilterMenu<T>({
  column,
  filter,
  values,
  onChange,
  t,
  asButton = false,
}: {
  column: TableColumn<T>;
  filter: TableFilter;
  values: readonly string[];
  onChange: (values: string[]) => void;
  t: Strings;
  /** A labelled button (the card toolbar) instead of an icon in the header. */
  asButton?: boolean;
}) {
  const active = values.length > 0;
  const multiple = filter.multiple !== false;
  const name = `${fill(t.tableFilter, { column: column.header })}${active ? ` (${values.length})` : ""}`;
  const item = cn(
    "flex min-h-hit cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-body outline-none select-none",
    "data-highlighted:bg-paper-shade data-disabled:cursor-not-allowed data-disabled:opacity-45",
  );
  const indicator = <CheckIcon aria-hidden className="size-icon text-accent" />;
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={asButton ? undefined : name}
        className={
          asButton
            ? cn(
                "inline-flex h-control-md cursor-pointer items-center gap-2 rounded-md border bg-paper-card px-3 text-label text-ink [&_svg]:size-icon-sm",
                active ? "border-accent text-accent" : "border-rule-strong",
                transitionColors,
                focusRing,
              )
            : cn(iconButtonClass({ size: "sm" }), "[&_svg]:size-icon-sm", active && "text-accent")
        }
      >
        <FilterIcon aria-hidden />
        {asButton && (
          <>
            {column.header}
            {active && <span className="text-caption">({values.length})</span>}
            <VisuallyHidden>{name}</VisuallyHidden>
          </>
        )}
        {!asButton && active && <span aria-hidden className="absolute end-0.5 top-0.5 size-1.5 rounded-pill bg-accent" />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={unit} className="z-50 outline-none">
          <Menu.Popup
            aria-label={name}
            className={cn(
              "max-h-(--available-height) min-w-48 overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            {multiple ? (
              filter.options.map((o) => (
                <Menu.CheckboxItem
                  key={o.value}
                  className={item}
                  checked={values.includes(o.value)}
                  closeOnClick={false}
                  onCheckedChange={(on) => onChange(on ? [...values, o.value] : values.filter((v) => v !== o.value))}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  <Menu.CheckboxItemIndicator className="flex">{indicator}</Menu.CheckboxItemIndicator>
                </Menu.CheckboxItem>
              ))
            ) : (
              <Menu.RadioGroup value={values[0] ?? null} onValueChange={(v: string) => onChange([v])}>
                {filter.options.map((o) => (
                  <Menu.RadioItem key={o.value} value={o.value} className={item} closeOnClick>
                    <span className="min-w-0 flex-1">{o.label}</span>
                    <Menu.RadioItemIndicator className="flex">{indicator}</Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            )}
            <Menu.Separator className="my-1 h-px bg-rule" />
            <Menu.Item className={cn(item, "text-accent")} disabled={!active} onClick={() => onChange([])}>
              {t.tableClearFilter}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** A bare checkbox or radio in a 44 hit cell, named by `label`. */
function SelectBox({
  type,
  label,
  checked,
  indeterminate = false,
  disabled = false,
  name,
  onChange,
}: {
  type: "checkbox" | "radio";
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  name?: string;
  onChange: (on: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  const Mark = indeterminate ? MinusIcon : CheckIcon;
  return (
    <label
      className={cn("relative mx-auto grid size-hit place-items-center", disabled ? "cursor-not-allowed" : "cursor-pointer")}
    >
      <input
        ref={ref}
        type={type}
        name={type === "radio" ? name : undefined}
        aria-label={label}
        checked={checked}
        disabled={disabled}
        // The row takes Space and the arrows: one tab stop per table, not one per box.
        tabIndex={-1}
        onChange={(e) => onChange(type === "radio" ? true : e.target.checked)}
        className={cn(
          "peer m-0 size-icon cursor-[inherit] appearance-none border-2 border-rule-strong bg-paper-card",
          type === "radio" ? "rounded-pill" : "rounded-sm",
          "checked:border-accent checked:bg-accent indeterminate:border-accent indeterminate:bg-accent",
          "enabled:hover:border-accent disabled:border-rule disabled:bg-paper-shade disabled:checked:border-rule-strong disabled:checked:bg-rule-strong",
          transitionColors,
          focusRing,
        )}
      />
      {type === "radio" ? (
        <span aria-hidden className="pointer-events-none absolute hidden size-2 rounded-pill bg-on-accent peer-checked:block" />
      ) : (
        <Mark
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute hidden size-icon-sm text-on-accent peer-checked:block peer-indeterminate:block"
        />
      )}
    </label>
  );
}

function ExpandButton({ open, controls, label, onToggle }: { open: boolean; controls: string; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      aria-label={label}
      tabIndex={-1}
      onClick={onToggle}
      className={cn(iconButtonClass({ size: "sm" }), "[&_svg]:size-icon")}
    >
      <ChevronRightIcon
        aria-hidden
        className={cn("transition-transform duration-(--duration-fast) ease-standard rtl:-scale-x-100", open && "rotate-90 rtl:rotate-90")}
      />
    </button>
  );
}

/** The empty or error block, the same in both views. */
function StateBlock<T>({ s }: { s: Shared<T> }) {
  if (s.error) {
    return (
      <EmptyState
        tone="danger"
        headingLevel={3}
        title={s.t.tableError}
        body={s.error === true ? undefined : s.error}
        action={
          s.onRetry && (
            <Button variant="secondary" onClick={s.onRetry}>
              {s.t.tableRetry}
            </Button>
          )
        }
      />
    );
  }
  return <>{s.empty ?? <EmptyState headingLevel={3} title={s.t.tableEmpty} />}</>;
}

/* ============================================================
   Cards view (phones)
   ============================================================ */

function CardsView<T>(s: Shared<T>) {
  const { columns, rows, rowKey, selection, expandable, rowActions, summary, t, virtual = false } = s;
  const scroller = useRef<HTMLDivElement>(null);
  const win = useRowWindow({
    count: rows.length,
    // A first guess: title + a line per field + padding; the first card is measured.
    estimate: (columns.length + 1) * tokens.text.body.size * tokens.text.body.lineHeight + unit * 10,
    ref: scroller,
    enabled: virtual,
    fallbackHeight: typeof s.maxHeight === "number" ? s.maxHeight : rowEstimate(s.density) * 10,
  });
  const rowProps = useRowNav(s, win, scroller);
  const title = titleColumn(columns);
  const fields = columns.filter((c) => c !== title && c.card !== "hidden");
  const sortable = columns.filter((c) => c.sortable);
  const filterable = columns.filter((c) => c.filter);
  const primary = s.sort[0];

  const tools = (
    <>
      {(selection?.mode !== "radio" && selection) || sortable.length > 0 || filterable.length > 0 ? (
        <div className="flex flex-wrap items-end gap-3">
          {sortable.length > 0 && (
            <Select
              label={t.tableSortBy}
              className="min-w-0 flex-1 basis-48"
              value={primary ? `${primary.key}:${primary.direction}` : "none"}
              onValueChange={(v) => {
                if (v === "none") return s.onSortChange?.([]);
                const [key = "", direction] = v.split(":");
                s.onSortChange?.([{ key, direction: direction === "desc" ? "desc" : "asc" }]);
              }}
              options={[
                { value: "none", label: t.tableSortNone },
                ...sortable.flatMap((c) => [
                  { value: `${c.key}:asc`, label: `${c.header} · ${t.tableSortAscending}` },
                  { value: `${c.key}:desc`, label: `${c.header} · ${t.tableSortDescending}` },
                ]),
              ]}
            />
          )}
          {filterable.map((c) => (
            <FilterMenu
              key={c.key}
              column={c}
              filter={c.filter!}
              values={s.filters[c.key] ?? []}
              onChange={(v) => s.setFilter(c.key, v)}
              t={t}
              asButton
            />
          ))}
          {selection && selection.mode !== "radio" && (
            <Checkbox
              label={t.tableSelectPage}
              checked={s.headerBox.checked}
              indeterminate={s.headerBox.indeterminate}
              disabled={s.headerBox.disabled}
              onCheckedChange={s.headerBox.onChange}
              className="basis-full"
            />
          )}
        </div>
      ) : null}
    </>
  );

  const showError = !!s.error;
  const showSkeleton = !showError && s.loading && rows.length === 0;
  const showEmpty = !showError && !s.loading && rows.length === 0;
  const card = "rounded-lg border p-inset";

  let content: ReactNode;
  if (showError || showEmpty) {
    content = (
      <div className={cn(card, "border-rule bg-paper-card")}>
        <StateBlock s={s} />
      </div>
    );
  } else if (showSkeleton) {
    content = (
      <div aria-hidden className="flex flex-col gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={cn(card, "flex flex-col gap-2 border-rule bg-paper-card")}>
            <Skeleton className="w-1/2" />
            <Skeleton />
            <Skeleton className="w-2/3" />
          </div>
        ))}
      </div>
    );
  } else {
    const items: ReactNode[] = [];
    for (let index = win.start; index < win.end; index++) {
      const row = rows[index]!;
      const key = rowKey(row);
      const selected = s.allSelected || s.selectedSet.has(key);
      const canExpand = expandable && !virtual && expandable.canExpand?.(row) !== false;
      const open = canExpand && expandable.expanded.includes(key);
      const name = title ? textOf(cellValue(row, title)) : String(index + 1);
      const detailId = `${s.id}-card-detail-${key}`;
      items.push(
        <li key={key} ref={index === win.start ? win.measure : undefined} className="pb-3">
          <div
            aria-label={name}
            className={cn(
              card,
              "outline-none",
              focusRingInset,
              selected ? "border-accent bg-accent-soft" : "border-rule bg-paper-card",
              s.onRowActivate && "cursor-pointer",
            )}
            {...rowProps(index, row)}
            role="group"
          >
            <div className="flex items-start gap-1">
              {selection && (
                <div className="-my-2.5 -ms-3">
                  <SelectBox
                    type={selection.mode === "radio" ? "radio" : "checkbox"}
                    name={`${s.id}-card-pick`}
                    label={fill(t.tableSelectRow, { row: name })}
                    checked={selected}
                    disabled={selection.disabled?.(row) ?? false}
                    onChange={(on) => s.toggleRow(row, on)}
                  />
                </div>
              )}
              <div className={cn("min-w-0 flex-1 text-body font-semibold text-ink", virtual && "truncate")}>
                {title && cellContent(title, row, index)}
              </div>
              {rowActions && <div className="-my-2.5 -me-2 flex shrink-0 items-center gap-1">{rowActions(row)}</div>}
            </div>
            {fields.length > 0 && (
              <dl className="mt-2 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1">
                {fields.map((c) => (
                  <Fragment key={c.key}>
                    <dt className="text-small text-ink-faint">{c.group ? `${c.group} · ${c.header}` : c.header}</dt>
                    <dd className={cn("m-0 min-w-0 text-body text-ink-soft", c.numeric && "font-mono tabular-nums", virtual && "truncate")}>
                      {cellContent(c, row, index)}
                    </dd>
                  </Fragment>
                ))}
              </dl>
            )}
            {canExpand && (
              <>
                <button
                  type="button"
                  aria-expanded={!!open}
                  aria-controls={open ? detailId : undefined}
                  tabIndex={-1}
                  onClick={() => s.toggleExpanded(row, !open)}
                  className={cn(
                    "mt-1 -mb-2 inline-flex min-h-hit cursor-pointer items-center gap-1 rounded-sm text-label text-accent",
                    focusRing,
                  )}
                >
                  <ChevronDownIcon
                    aria-hidden
                    className={cn("size-icon-sm transition-transform duration-(--duration-fast) ease-standard", open && "rotate-180")}
                  />
                  {open ? t.collapse : t.expand}
                  <VisuallyHidden>: {name}</VisuallyHidden>
                </button>
                {open && (
                  <div id={detailId} className="mt-2 border-t border-rule pt-3 text-ink-soft">
                    {expandable.render(row)}
                  </div>
                )}
              </>
            )}
          </div>
        </li>,
      );
    }
    content = (
      <>
        <ul
          aria-label={s.label}
          aria-busy={s.loading || undefined}
          className="m-0 list-none p-0"
          style={virtual ? { paddingTop: win.before, paddingBottom: win.after } : undefined}
        >
          {items}
        </ul>
        {summary && (
          <dl className={cn(card, "m-0 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1 border-rule-strong bg-paper-shade")}>
            {columns
              .filter((c) => summary[c.key] !== undefined)
              .map((c) => (
                <Fragment key={c.key}>
                  <dt className="text-small text-ink-faint">{c === title ? "" : c.header}</dt>
                  <dd className={cn("m-0 min-w-0 font-semibold text-ink", c.numeric && "font-mono tabular-nums")}>{summary[c.key]}</dd>
                </Fragment>
              ))}
          </dl>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {tools}
      {s.caption && <div className="text-label text-ink">{s.caption}</div>}
      {/* Cards scroll with the page (no scroller inside a phone screen) unless they are virtual. */}
      <div
        ref={scroller}
        className={cn(virtual && "overflow-y-auto overscroll-contain")}
        style={virtual ? { maxHeight: s.maxHeight } : undefined}
      >
        {content}
      </div>
    </div>
  );
}
