"use client";

import { tokens } from "@thichhoc-org/tokens";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { Highlighted } from "./autocomplete.js";
import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, ChevronRightIcon, MinusIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { useRowWindow } from "./table-utils.js";
import { foldText, textMatches } from "./text-match.js";

/** One node of a Tree (and TreeSelect). `isLeaf: false` without `children` = its children load on expand. */
export interface TreeItem {
  value: string;
  label: string;
  children?: readonly TreeItem[];
  disabled?: boolean;
  isLeaf?: boolean;
  /** Before the label (a folder, a lesson type). */
  icon?: ReactNode;
}

/** `none`: rows only open; `single` / `multiple`: a click or Enter picks rows. */
export type TreeSelectionMode = "none" | "single" | "multiple";

/** A drop: put `value` before / after `target`, or inside it as its last child. */
export interface TreeMove {
  value: string;
  target: string;
  position: "before" | "after" | "inside";
}

/** Checkbox state of a row. */
export type TreeCheckState = "checked" | "unchecked" | "mixed";

export interface TreeProps {
  /** Accessible name of the tree. */
  label: string;
  items: readonly TreeItem[];
  /** Open branches. */
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (values: string[]) => void;
  selectionMode?: TreeSelectionMode;
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (values: string[]) => void;
  /** A checkbox per row, cascading to descendants; branches show mixed. */
  checkable?: boolean;
  /** Checked leaves and fully checked branches. */
  checked?: readonly string[];
  defaultChecked?: readonly string[];
  onCheckedChange?: (values: string[]) => void;
  /** Loads a branch's children (the app adds them to `items`); a spinner shows meanwhile. */
  onLoadChildren?: (item: TreeItem) => Promise<void>;
  /** Rows can be dragged (and moved with Alt + ↑ / ↓); `onMove` reorders `items`. */
  draggable?: boolean;
  onMove?: (move: TreeMove) => void;
  /** Scroll inside this height (px); rows become virtual (only the visible ones render). */
  height?: number;
  /** Show only matching items (accent-insensitive) and their ancestors, all open, the match marked. */
  query?: string;
  /** Extra content in a row (a badge); default the label. */
  renderLabel?: (item: TreeItem) => ReactNode;
  /** Layout only. */
  className?: string;
}

/* ---------------- structure ---------------- */

interface NodeInfo {
  item: TreeItem;
  parent: string | null;
  level: number;
}

/** value → item, parent and level, for every item in the tree. */
export function indexTree(items: readonly TreeItem[]): Map<string, NodeInfo> {
  const map = new Map<string, NodeInfo>();
  const walk = (list: readonly TreeItem[], parent: string | null, level: number) => {
    for (const item of list) {
      map.set(item.value, { item, parent, level });
      if (item.children) walk(item.children, item.value, level + 1);
    }
  };
  walk(items, null, 1);
  return map;
}

const isBranch = (item: TreeItem) => (item.children?.length ?? 0) > 0 || (item.isLeaf === false && !item.children);

/* ---------------- checking (cascade) ---------------- */

/** True when `value` or one of its ancestors is in `set` (a checked branch stands for its descendants). */
function coveredBy(value: string, set: ReadonlySet<string>, index: Map<string, NodeInfo>): boolean {
  for (let v: string | null = value; v !== null; v = index.get(v)?.parent ?? null) if (set.has(v)) return true;
  return false;
}

/** Enabled leaves under `item` (the item itself when it has no loaded children). */
function leavesOf(item: TreeItem, out: TreeItem[] = []): TreeItem[] {
  if (!item.children?.length) {
    if (!item.disabled) out.push(item);
  } else {
    for (const c of item.children) if (!c.disabled) leavesOf(c, out);
  }
  return out;
}

/** The checkbox state of every item, from the checked values. */
export function checkStates(items: readonly TreeItem[], checked: readonly string[]): Map<string, TreeCheckState> {
  const index = indexTree(items);
  const set = new Set(checked);
  const states = new Map<string, TreeCheckState>();
  const visit = (item: TreeItem): TreeCheckState => {
    let state: TreeCheckState;
    if (!item.children?.length) {
      // A disabled leaf keeps its own state: a checked branch does not reach it.
      state = (item.disabled ? set.has(item.value) : coveredBy(item.value, set, index)) ? "checked" : "unchecked";
    } else {
      const kids = item.children.map(visit);
      const enabled = item.children.map((c, i) => (c.disabled ? null : kids[i])).filter((s) => s !== null);
      if (enabled.length === 0) state = coveredBy(item.value, set, index) ? "checked" : "unchecked";
      else if (enabled.every((s) => s === "checked")) state = "checked";
      else if (enabled.some((s) => s !== "unchecked")) state = "mixed";
      else state = "unchecked";
    }
    states.set(item.value, state);
    return state;
  };
  items.forEach(visit);
  return states;
}

/** Checked values (checked leaves and fully checked branches) after checking (`on`) or unchecking `value` and its descendants. */
export function toggleChecked(items: readonly TreeItem[], checked: readonly string[], value: string, on: boolean): string[] {
  const index = indexTree(items);
  const node = index.get(value);
  if (!node) return [...checked];
  const set = new Set(checked);
  // Expand every checked branch into its leaves first, so the toggle works on leaves only.
  const leaves = new Set<string>();
  const collect = (list: readonly TreeItem[]) => {
    for (const it of list) {
      if (it.children?.length) collect(it.children);
      else if (it.disabled ? set.has(it.value) : coveredBy(it.value, set, index)) leaves.add(it.value);
    }
  };
  collect(items);
  for (const leaf of leavesOf(node.item)) {
    if (on) leaves.add(leaf.value);
    else leaves.delete(leaf.value);
  }
  if (!node.item.children?.length && !node.item.disabled) {
    if (on) leaves.add(value);
    else leaves.delete(value);
  }
  const states = checkStates(items, [...leaves]);
  const out: string[] = [];
  for (const [v, s] of states) if (s === "checked") out.push(v);
  return out;
}

/* ---------------- visible rows ---------------- */

interface Row {
  item: TreeItem;
  level: number;
  parent: string | null;
  setSize: number;
  posInSet: number;
  branch: boolean;
  open: boolean;
}

function visibleRows(items: readonly TreeItem[], expanded: ReadonlySet<string>, query: string): Row[] {
  const rows: Row[] = [];
  const searching = foldText(query).trim() !== "";
  const matches = new Map<TreeItem, boolean>();
  const keep = (item: TreeItem): boolean => {
    const cached = matches.get(item);
    if (cached !== undefined) return cached;
    const hit = textMatches(item.label, query) || (item.children ?? []).some(keep);
    matches.set(item, hit);
    return hit;
  };
  const walk = (list: readonly TreeItem[], parent: string | null, level: number) => {
    const shown = searching ? list.filter(keep) : list;
    shown.forEach((item, i) => {
      const branch = isBranch(item);
      const open = branch && (searching ? (item.children ?? []).some(keep) : expanded.has(item.value));
      rows.push({ item, level, parent, setSize: shown.length, posInSet: i + 1, branch, open });
      if (open && item.children) walk(item.children, item.value, level + 1);
    });
  };
  walk(items, null, 1);
  return rows;
}

/* ---------------- state helpers ---------------- */

function useListState(value: readonly string[] | undefined, initial: readonly string[] | undefined, onChange?: (v: string[]) => void) {
  const [inner, setInner] = useState<readonly string[]>(initial ?? []);
  const current = value ?? inner;
  const set = useCallback(
    (next: string[]) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

/* ---------------- the tree ---------------- */

export interface TreeViewProps extends TreeProps {
  /** TreeSelect: false keeps a row from being picked (a branch only opens). */
  canSelect?: (item: TreeItem) => boolean;
  /** TreeSelect: a row was picked with a click or Enter (after `onSelectedChange`). */
  onPick?: (item: TreeItem) => void;
  /** TreeSelect: the id of the tree element. */
  id?: string;
  /** TreeSelect: Esc in the tree. */
  onEscape?: () => void;
}

const ROW = tokens.size.hit;

/**
 * A hierarchy that opens level by level, with selection, cascading checkboxes, drag to reorder, async children and
 * virtual scrolling. An ARIA tree with one roving tab stop. Spec: docs/components/tree.md.
 */
export function Tree(props: TreeProps) {
  return <TreeView {...props} />;
}

/** Tree with the hooks TreeSelect needs. Not exported from the package. */
export function TreeView({
  label,
  items,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selectionMode = "single",
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  checkable = false,
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  onLoadChildren,
  draggable = false,
  onMove,
  height,
  query = "",
  renderLabel,
  className,
  canSelect,
  onPick,
  id,
  onEscape,
}: TreeViewProps) {
  const [expandedList, setExpanded] = useListState(expandedProp, defaultExpanded, onExpandedChange);
  const [selected, setSelected] = useListState(selectedProp, defaultSelected, onSelectedChange);
  const [checked, setChecked] = useListState(checkedProp, defaultChecked, onCheckedChange);
  const [loading, setLoading] = useState<ReadonlySet<string>>(() => new Set());
  const [focused, setFocused] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ value: string; over?: string; position?: TreeMove["position"] } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  const typeahead = useRef({ text: "", at: 0 });

  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const index = useMemo(() => indexTree(items), [items]);
  const states = useMemo(() => (checkable ? checkStates(items, checked) : null), [checkable, items, checked]);
  const rows = useMemo(() => visibleRows(items, expanded, query), [items, expanded, query]);
  const virtual = height !== undefined;
  const win = useRowWindow({ count: rows.length, estimate: ROW, ref: scroller, enabled: virtual, fallbackHeight: height ?? ROW * 10 });

  const rowIndex = useMemo(() => new Map(rows.map((r, i) => [r.item.value, i])), [rows]);
  const focusValue =
    focused !== null && rowIndex.has(focused)
      ? focused
      : (rows.find((r) => selectedSet.has(r.item.value) && !r.item.disabled) ?? rows.find((r) => !r.item.disabled) ?? rows[0])?.item.value;

  // Move DOM focus after a keyboard move (the row may only render after a virtual scroll).
  useEffect(() => {
    if (!pendingFocus.current || focusValue === undefined) return;
    const el = [...(scroller.current?.querySelectorAll<HTMLElement>("[data-value]") ?? [])].find(
      (n) => n.dataset.value === focusValue,
    );
    if (el) {
      pendingFocus.current = false;
      el.focus({ preventScroll: virtual });
    }
  });

  function moveFocus(i: number) {
    const row = rows[i];
    if (!row) return;
    setFocused(row.item.value);
    pendingFocus.current = true;
    if (virtual) win.scrollToIndex(i);
  }

  async function setOpen(item: TreeItem, open: boolean) {
    const next = new Set(expanded);
    if (open) next.add(item.value);
    else next.delete(item.value);
    setExpanded([...next]);
    if (open && item.isLeaf === false && !item.children && onLoadChildren && !loading.has(item.value)) {
      setLoading((l) => new Set(l).add(item.value));
      try {
        await onLoadChildren(item);
      } finally {
        setLoading((l) => {
          const n = new Set(l);
          n.delete(item.value);
          return n;
        });
      }
    }
  }

  function pick(item: TreeItem) {
    if (item.disabled || selectionMode === "none") return false;
    if (canSelect && !canSelect(item)) return false;
    if (selectionMode === "single") setSelected([item.value]);
    else setSelected(selectedSet.has(item.value) ? selected.filter((v) => v !== item.value) : [...selected, item.value]);
    onPick?.(item);
    return true;
  }

  function check(item: TreeItem) {
    if (item.disabled || !states) return;
    setChecked(toggleChecked(items, checked, item.value, states.get(item.value) !== "checked"));
  }

  function activate(row: Row) {
    setFocused(row.item.value);
    if (row.item.disabled) return;
    if (pick(row.item)) return;
    if (checkable) check(row.item);
    else if (row.branch) void setOpen(row.item, !row.open);
  }

  function siblingsOf(value: string): readonly TreeItem[] {
    const parent = index.get(value)?.parent;
    return parent == null ? items : (index.get(parent)?.item.children ?? []);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>, i: number) {
    const row = rows[i]!;
    const item = row.item;
    if (e.altKey && draggable && onMove && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const sibs = siblingsOf(item.value);
      const at = sibs.findIndex((s) => s.value === item.value);
      const other = sibs[e.key === "ArrowUp" ? at - 1 : at + 1];
      if (other) onMove({ value: item.value, target: other.value, position: e.key === "ArrowUp" ? "before" : "after" });
      pendingFocus.current = true;
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveFocus(Math.min(rows.length - 1, i + 1));
        return;
      case "ArrowUp":
        e.preventDefault();
        moveFocus(Math.max(0, i - 1));
        return;
      case "Home":
        e.preventDefault();
        moveFocus(0);
        return;
      case "End":
        e.preventDefault();
        moveFocus(rows.length - 1);
        return;
      case "ArrowRight":
        e.preventDefault();
        if (!row.branch || item.disabled) return;
        if (!row.open) void setOpen(item, true);
        else if (rows[i + 1]?.parent === item.value) moveFocus(i + 1);
        return;
      case "ArrowLeft":
        e.preventDefault();
        if (row.branch && row.open && !query) void setOpen(item, false);
        else if (row.parent !== null) moveFocus(rowIndex.get(row.parent) ?? i);
        return;
      case "Enter":
        e.preventDefault();
        activate(row);
        return;
      case " ":
        e.preventDefault();
        if (checkable) check(item);
        else activate(row);
        return;
      case "Escape":
        if (onEscape) {
          e.preventDefault();
          onEscape();
        }
        return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      const t = typeahead.current;
      t.text = now - t.at > 700 ? e.key : t.text + e.key;
      t.at = now;
      const want = foldText(t.text);
      for (let k = 1; k <= rows.length; k++) {
        const j = (i + (t.text.length > 1 ? 0 : 1) + k - 1) % rows.length;
        if (foldText(rows[j]!.item.label).startsWith(want)) {
          moveFocus(j);
          break;
        }
      }
    }
  }

  /* -------- drag and drop -------- */

  function isInside(value: string, ancestor: string) {
    for (let v: string | null = value; v !== null; v = index.get(v)?.parent ?? null) if (v === ancestor) return true;
    return false;
  }

  function dropPosition(e: DragEvent<HTMLElement>): TreeMove["position"] {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.height <= 0) return "inside";
    const y = (e.clientY - rect.top) / rect.height;
    return y < 0.25 ? "before" : y > 0.75 ? "after" : "inside";
  }

  function dragHandlers(row: Row) {
    if (!draggable || row.item.disabled) return {};
    const value = row.item.value;
    return {
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        e.dataTransfer?.setData?.("text/plain", value);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
        setDrag({ value });
      },
      onDragEnd: () => setDrag(null),
    };
  }

  function dropHandlers(row: Row) {
    if (!draggable) return {};
    const target = row.item.value;
    const valid = () => drag !== null && !isInside(target, drag.value);
    return {
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (!valid()) return;
        e.preventDefault();
        const position = dropPosition(e);
        if (drag!.over !== target || drag!.position !== position) setDrag({ value: drag!.value, over: target, position });
      },
      onDragLeave: () => {
        if (drag?.over === target) setDrag({ value: drag.value });
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (!valid()) return;
        e.preventDefault();
        onMove?.({ value: drag!.value, target, position: dropPosition(e) });
        setDrag(null);
      },
    };
  }

  /* -------- render -------- */

  const shown = virtual ? rows.slice(win.start, win.end) : rows;
  return (
    <div
      ref={scroller}
      id={id}
      role="tree"
      aria-label={label}
      aria-multiselectable={selectionMode === "multiple" || undefined}
      className={cn("min-w-0 font-body text-ink", virtual && "overflow-y-auto overscroll-contain", className)}
      style={virtual ? { height } : undefined}
    >
      {virtual && win.before > 0 && <div aria-hidden style={{ height: win.before }} />}
      {shown.map((row) => {
        const i = rowIndex.get(row.item.value)!;
        const { item } = row;
        const isSelected = selectionMode !== "none" && selectedSet.has(item.value);
        const state = states?.get(item.value);
        const busy = loading.has(item.value);
        const dropping = drag?.over === item.value ? drag.position : undefined;
        return (
          <div
            key={item.value}
            data-value={item.value}
            role="treeitem"
            tabIndex={item.value === focusValue ? 0 : -1}
            aria-level={row.level}
            aria-setsize={row.setSize}
            aria-posinset={row.posInSet}
            aria-expanded={row.branch ? row.open : undefined}
            aria-selected={selectionMode !== "none" ? isSelected : undefined}
            aria-checked={state === undefined ? undefined : state === "mixed" ? "mixed" : state === "checked"}
            aria-disabled={item.disabled || undefined}
            aria-busy={busy || undefined}
            onKeyDown={(e) => onKeyDown(e, i)}
            onFocus={() => setFocused(item.value)}
            onClick={() => activate(row)}
            {...dragHandlers(row)}
            {...dropHandlers(row)}
            className={cn(
              "relative flex min-h-hit cursor-pointer items-center gap-1 rounded-sm pe-3 text-body select-none",
              virtual && "h-hit",
              transitionColors,
              focusRingInset,
              isSelected ? "bg-accent-soft" : "hover:bg-paper-shade",
              item.disabled && "cursor-not-allowed opacity-45",
              drag?.value === item.value && "opacity-45",
              dropping === "before" && "before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-accent",
              dropping === "after" && "before:absolute before:inset-x-0 before:bottom-0 before:h-0.5 before:bg-accent",
              dropping === "inside" && "inset-ring-2 inset-ring-accent",
            )}
            style={{ paddingInlineStart: `calc(var(--space-unit) * 6 * ${row.level - 1})` }}
          >
            <span
              aria-hidden
              onClick={(e) => {
                if (!row.branch || item.disabled) return;
                e.stopPropagation();
                setFocused(item.value);
                void setOpen(item, !row.open);
              }}
              className="grid size-8 shrink-0 place-items-center text-ink-faint"
            >
              {busy ? (
                <Spinner size="sm" label="" />
              ) : row.branch ? (
                <ChevronRightIcon
                  className={cn("size-icon transition-transform duration-(--duration-fast) ease-standard", row.open && "rotate-90")}
                />
              ) : null}
            </span>
            {state !== undefined && (
              <span
                aria-hidden
                onClick={(e) => {
                  e.stopPropagation();
                  setFocused(item.value);
                  check(item);
                }}
                className={cn(
                  "me-2 grid size-icon shrink-0 place-items-center rounded-sm border-2 text-on-accent",
                  transitionColors,
                  state === "unchecked" ? "border-rule-strong bg-paper-card" : "border-accent bg-accent",
                )}
              >
                {state === "checked" && <CheckIcon strokeWidth={3} className="size-icon-sm" />}
                {state === "mixed" && <MinusIcon strokeWidth={3} className="size-icon-sm" />}
              </span>
            )}
            {item.icon != null && <span className="flex shrink-0 text-ink-soft [&_svg]:size-icon">{item.icon}</span>}
            <span className={cn("min-w-0 flex-1 py-2", virtual && "truncate")}>
              {renderLabel ? renderLabel(item) : <Highlighted label={item.label} query={query} />}
            </span>
          </div>
        );
      })}
      {virtual && win.after > 0 && <div aria-hidden style={{ height: win.after }} />}
    </div>
  );
}
