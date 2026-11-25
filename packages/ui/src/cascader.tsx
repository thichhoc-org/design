"use client";

import { Field } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import { tokens } from "@thichhoc-org/tokens";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { Highlighted } from "./autocomplete.js";
import { transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { controlClass, FieldFrame, fieldButton, FieldShell, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ClearIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { formatString } from "./strings.js";
import { textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";

/** One level of a Cascader: a leaf, a branch with `children`, or a branch to load (`isLeaf: false`). */
export interface CascaderOption {
  value: string;
  label: string;
  children?: CascaderOption[];
  disabled?: boolean;
  /** `false` without `children`: a branch whose children `onLoadChildren` fetches. */
  isLeaf?: boolean;
}

export interface CascaderProps extends FieldShellProps {
  size?: FieldSize;
  variant?: FieldVariant;
  placeholder?: string;
  /** A clear button while there is a value. */
  clearable?: boolean;
  /** The tree of options. The app supplies it, all at once or level by level. */
  options: readonly CascaderOption[];
  /** The picked path of values, root first; `null` = nothing. */
  value?: readonly string[] | null;
  defaultValue?: readonly string[] | null;
  /** The new path and its option objects (`[]`, `[]` when cleared). */
  onValueChange?: (path: string[], options: CascaderOption[]) => void;
  /** Called when a branch without children opens; add its `children` to `options`. A spinner shows meanwhile. */
  onLoadChildren?: (option: CascaderOption) => Promise<void>;
  /** Any level can be picked, not only leaves. */
  changeOnSelect?: boolean;
  /** Typing searches every path, accent-insensitive across levels. */
  searchable?: boolean;
  /** Between the labels of the shown path. */
  separator?: string;
  /** The text shown for a path (default: its labels joined by `separator`). */
  displayRender?: (labels: string[]) => string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submits the last value of the path. */
  name?: string;
  /** Layout only. */
  className?: string;
}

const isBranch = (o: CascaderOption) => (o.children?.length ?? 0) > 0 || o.isLeaf === false;

/** The option objects along `path` (as far as they are known). */
function walk(options: readonly CascaderOption[], path: readonly string[]): CascaderOption[] {
  const out: CascaderOption[] = [];
  let level: readonly CascaderOption[] | undefined = options;
  for (const v of path) {
    const o: CascaderOption | undefined = level?.find((x) => x.value === v);
    if (!o) break;
    out.push(o);
    level = o.children;
  }
  return out;
}

/** Every pickable path (leaves; every level with `all`), for search. */
function flatten(options: readonly CascaderOption[], all: boolean, prefix: CascaderOption[] = [], out: CascaderOption[][] = []) {
  for (const o of options) {
    if (o.disabled) continue;
    const path = [...prefix, o];
    if (all || !isBranch(o)) out.push(path);
    if (o.children) flatten(o.children, all, path, out);
  }
  return out;
}

/** Below the `sm` breakpoint (phones): one level at a time. Without matchMedia (server, jsdom): columns. */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(`(width < ${tokens.breakpoint.sm / 16}rem)`);
    const read = () => setNarrow(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);
  return narrow;
}

const rowClass = cn(
  "flex min-h-hit w-full cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-start text-body outline-none select-none",
  "hover:bg-paper-shade aria-disabled:cursor-not-allowed aria-disabled:opacity-45 aria-disabled:hover:bg-transparent",
  transitionColors,
);

/**
 * A field that picks a path through nested options (Tỉnh/Thành → Phường/Xã): columns from `sm`, one level at a time
 * on phones, and search across levels. The focus stays in the field. Spec: docs/components/cascader.md.
 */
export function Cascader({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  variant = "outlined",
  placeholder,
  clearable = false,
  options,
  value,
  defaultValue,
  onValueChange,
  onLoadChildren,
  changeOnSelect = false,
  searchable = true,
  separator = " / ",
  displayRender,
  disabled = false,
  readOnly = false,
  required,
  name,
  className,
}: CascaderProps) {
  const s = useStrings();
  const id = useId();
  const narrow = useNarrow();
  const frameRef = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<readonly string[]>(defaultValue ?? []);
  const committed = (value === undefined ? inner : value) ?? [];
  const [open, setOpen] = useState(false);
  /** The open branches: column k + 1 lists the children of `active[k]`. */
  const [active, setActive] = useState<string[]>([]);
  const [focus, setFocus] = useState<{ col: number; index: number }>({ col: 0, index: -1 });
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState<ReadonlySet<string>>(new Set());

  const committedOptions = walk(options, committed);
  const labels = committedOptions.map((o) => o.label);
  const display = committed.length === 0 ? "" : displayRender ? displayRender(labels) : labels.join(separator);
  const searching = query.trim() !== "";

  const activeOptions = walk(options, active);
  const columns: { parent: CascaderOption | null; items: readonly CascaderOption[] }[] = [{ parent: null, items: options }];
  for (const o of activeOptions) {
    if (o.children && o.children.length > 0) columns.push({ parent: o, items: o.children });
    else break;
  }
  const results = useMemo(
    () => (searching ? flatten(options, changeOnSelect).filter((p) => textMatches(p.map((o) => o.label).join(" "), query)) : []),
    [searching, options, changeOnSelect, query],
  );

  const optionId = (col: number, index: number) => `${id}-c${col}-${index}`;
  const activeDescendant = !open
    ? undefined
    : searching
      ? focus.index >= 0 && focus.index < results.length
        ? `${id}-r${focus.index}`
        : undefined
      : focus.index >= 0
        ? optionId(focus.col, focus.index)
        : undefined;

  useEffect(() => {
    if (activeDescendant) document.getElementById(activeDescendant)?.scrollIntoView?.({ block: "nearest" });
  }, [activeDescendant]);

  function show() {
    if (disabled || readOnly || open) return;
    // Open on the picked path: its branches expanded, the focus on its last option.
    const path = committedOptions;
    const branches = path.filter((o, i) => i < path.length - 1 || (isBranch(o) && (o.children?.length ?? 0) > 0));
    const lastCol = Math.max(0, path.length - 1);
    const level = lastCol === 0 ? options : (path[lastCol - 1]?.children ?? options);
    const index = path.length > 0 ? level.findIndex((o) => o.value === path[lastCol]!.value) : options.findIndex((o) => !o.disabled);
    setActive(branches.slice(0, lastCol).map((o) => o.value));
    setFocus({ col: lastCol, index });
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setQuery("");
  }

  function commit(path: CascaderOption[]) {
    const values = path.map((o) => o.value);
    if (value === undefined) setInner(values);
    onValueChange?.(values, path);
  }

  async function expand(col: number, option: CascaderOption, moveIn: boolean) {
    const nextActive = [...active.slice(0, col), option.value];
    setActive(nextActive);
    if (option.isLeaf === false && !option.children?.length && onLoadChildren) {
      setFocus({ col, index: columns[col]?.items.indexOf(option) ?? 0 });
      setLoading((l) => new Set(l).add(option.value));
      try {
        await onLoadChildren(option);
      } finally {
        setLoading((l) => {
          const next = new Set(l);
          next.delete(option.value);
          return next;
        });
      }
      return;
    }
    if (moveIn && option.children?.length) setFocus({ col: col + 1, index: option.children.findIndex((o) => !o.disabled) });
    else setFocus({ col, index: columns[col]?.items.indexOf(option) ?? 0 });
  }

  function activate(col: number, index: number, viaKeyboard: boolean) {
    const option = columns[col]?.items[index];
    if (!option || option.disabled) return;
    const path = [...walk(options, active.slice(0, col)), option];
    if (isBranch(option)) {
      if (changeOnSelect) commit(path);
      void expand(col, option, viaKeyboard || narrow);
    } else {
      commit(path);
      close();
    }
  }

  function pickResult(index: number) {
    const path = results[index];
    if (!path) return;
    commit(path);
    close();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (disabled || readOnly) return;
    const key = e.key;
    if (!open) {
      if (key === "ArrowDown" || (key === "Enter" && !searchable) || (key === " " && !searchable)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (searching) {
      const n = results.length;
      if (key === "ArrowDown" || key === "ArrowUp") {
        e.preventDefault();
        if (n === 0) return;
        const step = key === "ArrowDown" ? 1 : -1;
        setFocus({ col: 0, index: (focus.index + step + n) % n });
      } else if (key === "Enter") {
        e.preventDefault();
        pickResult(focus.index < 0 ? 0 : focus.index);
      }
      return;
    }
    const items = columns[focus.col]?.items ?? [];
    switch (key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (items.length === 0) return;
        const step = key === "ArrowDown" ? 1 : -1;
        let i = focus.index;
        for (let k = 0; k < items.length; k++) {
          i = (i + step + items.length) % items.length;
          if (!items[i]!.disabled) break;
        }
        setFocus({ col: focus.col, index: i });
        return;
      }
      case "Home":
      case "End":
        e.preventDefault();
        setFocus({ col: focus.col, index: key === "Home" ? 0 : items.length - 1 });
        return;
      case "ArrowRight": {
        const option = items[focus.index];
        if (option && !option.disabled && isBranch(option)) {
          e.preventDefault();
          void expand(focus.col, option, true);
        }
        return;
      }
      case "ArrowLeft":
        if (focus.col > 0) {
          e.preventDefault();
          back();
        }
        return;
      case "Enter":
        e.preventDefault();
        if (focus.index >= 0) activate(focus.col, focus.index, true);
        return;
    }
  }

  /** Up one level: the parent column, focused on the open branch. */
  function back() {
    const col = Math.max(0, focus.col - 1);
    const parentValue = active[col];
    const index = columns[col]?.items.findIndex((o) => o.value === parentValue) ?? 0;
    setActive(active.slice(0, narrow ? col : col + 1));
    setFocus({ col, index: Math.max(0, index) });
  }

  const shownColumns = narrow ? columns.slice(Math.min(focus.col, columns.length - 1), Math.min(focus.col, columns.length - 1) + 1) : columns;
  const firstShown = narrow ? Math.min(focus.col, columns.length - 1) : 0;
  const showClear = clearable && committed.length > 0 && !disabled && !readOnly;

  const column = (col: number, parent: CascaderOption | null, items: readonly CascaderOption[]): ReactNode => (
    <div
      key={col}
      role="listbox"
      id={`${id}-col${col}`}
      aria-label={parent ? parent.label : label}
      className={cn(
        "max-h-[min(var(--available-height),calc(var(--hit)*6.5))] min-w-48 shrink-0 overflow-y-auto overscroll-contain p-1",
        narrow ? "w-full" : "w-48",
        col > firstShown && "border-s border-rule",
      )}
    >
      {items.map((o, index) => {
        const branch = isBranch(o);
        const isOpen = active[col] === o.value;
        const chosen = committed[col] === o.value && committed.slice(0, col).every((v, k) => v === active[k]);
        const busy = loading.has(o.value);
        const focused = focus.col === col && focus.index === index;
        return (
          <div
            key={o.value}
            id={optionId(col, index)}
            role="option"
            aria-selected={chosen}
            aria-disabled={o.disabled || undefined}
            aria-haspopup={branch ? "listbox" : undefined}
            aria-expanded={branch ? isOpen : undefined}
            aria-busy={busy || undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setFocus({ col, index });
              activate(col, index, false);
            }}
            className={cn(rowClass, (focused || isOpen) && "bg-paper-shade", isOpen && "font-semibold", chosen && "text-accent")}
          >
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
            {busy ? (
              <Spinner size="sm" />
            ) : branch ? (
              <ChevronRightIcon aria-hidden className="size-icon shrink-0 text-ink-faint" />
            ) : chosen ? (
              <CheckIcon aria-hidden className="size-icon shrink-0 text-accent" />
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} disabled={disabled} className={className}>
      <Popover.Root
        open={open}
        onOpenChange={(next, details) => {
          if (next) return;
          const target = (details.event as Event | undefined)?.target;
          if (target instanceof Node && frameRef.current?.contains(target)) return;
          close();
        }}
      >
        <div ref={frameRef} className="min-w-0">
          <FieldFrame
            size={size}
            variant={variant}
            invalid={!!error}
            disabled={disabled}
            readOnly={readOnly}
            suffix={
              <span className="flex items-center gap-1">
                {showClear && (
                  <button
                    type="button"
                    aria-label={s.clear}
                    className={fieldButton}
                    onClick={() => {
                      if (value === undefined) setInner([]);
                      onValueChange?.([], []);
                      close();
                    }}
                  >
                    <ClearIcon aria-hidden />
                  </button>
                )}
                <ChevronDownIcon
                  aria-hidden
                  className={cn("transition-transform duration-(--duration-fast) ease-standard", open && "rotate-180")}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (open) close();
                    else show();
                  }}
                />
              </span>
            }
          >
            <Field.Control
              role="combobox"
              aria-expanded={open}
              aria-controls={open ? (searching ? `${id}-results` : `${id}-col${focus.col}`) : undefined}
              aria-activedescendant={activeDescendant}
              aria-autocomplete={searchable ? "list" : undefined}
              aria-haspopup="listbox"
              autoComplete="off"
              required={required}
              disabled={disabled}
              readOnly={readOnly || !searchable}
              placeholder={placeholder}
              value={searching || (open && query !== "") ? query : display}
              onValueChange={(text) => {
                setQuery(text);
                setFocus({ col: 0, index: text.trim() ? 0 : -1 });
                if (!open) setOpen(true);
              }}
              onClick={() => (open ? undefined : show())}
              onKeyDown={onKeyDown}
              onBlur={() => close()}
              className={cn(controlClass(), !searchable && "cursor-pointer")}
            />
          </FieldFrame>
        </div>
        {name && <input type="hidden" name={name} value={committed[committed.length - 1] ?? ""} />}
        <span aria-live="polite" className="sr-only">
          {searching ? formatString(s.resultCount, { count: results.length }) : ""}
        </span>
        <Popover.Portal>
          <Popover.Positioner anchor={frameRef} side="bottom" align="start" sideOffset={tokens.space.unit} className="z-50 outline-none">
            <Popover.Popup
              initialFocus={false}
              finalFocus={false}
              // the focus stays in the field (a press on a row or the scrollbar must not blur it)
              onMouseDown={(e) => e.preventDefault()}
              className={cn(
                "flex max-w-(--available-width) flex-col overflow-x-auto rounded-md border border-rule bg-paper-card font-body text-ink shadow-2 outline-none",
                narrow || searching ? "w-(--anchor-width)" : "min-w-(--anchor-width)",
                "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
                "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
              )}
            >
              {searching ? (
                results.length === 0 ? (
                  <div className="px-4 py-3 text-small text-ink-faint">{s.noResults}</div>
                ) : (
                  <div
                    role="listbox"
                    id={`${id}-results`}
                    aria-label={label}
                    className="max-h-[min(var(--available-height),calc(var(--hit)*6.5))] overflow-y-auto overscroll-contain p-1"
                  >
                    {results.map((path, i) => {
                      const text = path.map((o) => o.label).join(separator);
                      return (
                        <div
                          key={path.map((o) => o.value).join("\u0000")}
                          id={`${id}-r${i}`}
                          role="option"
                          aria-selected={focus.index === i}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pickResult(i)}
                          className={cn(rowClass, focus.index === i && "bg-paper-shade")}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            <Highlighted label={text} query={query} />
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <>
                  {narrow && firstShown > 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={back}
                      className={cn(rowClass, "border-b border-rule rounded-none font-semibold")}
                    >
                      <ChevronLeftIcon aria-hidden className="size-icon shrink-0 text-ink-faint" />
                      <span className="sr-only">{s.back}: </span>
                      <span className="min-w-0 truncate">{columns[firstShown]?.parent?.label}</span>
                    </button>
                  )}
                  <div className="flex">{shownColumns.map((c, k) => column(firstShown + k, c.parent, c.items))}</div>
                </>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </FieldShell>
  );
}
