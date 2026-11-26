"use client";

import { tokens } from "@thichhoc-org/tokens";
import { useId, useMemo, useRef, useState } from "react";

import { Highlighted } from "./autocomplete.js";
import { Checkbox } from "./checkbox.js";
import { fieldError, fieldHint, fieldLabel } from "./classes.js";
import { cn } from "./cn.js";
import { IconButton } from "./icon-button.js";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons.js";
import { SearchField } from "./search-field.js";
import { formatString } from "./strings.js";
import { useRowWindow } from "./table-utils.js";
import { textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";

export interface TransferOption {
  value: string;
  label: string;
  /** A second line under the label. */
  description?: string;
  /** Cannot be ticked or moved. */
  disabled?: boolean;
}

export interface TransferProps {
  /** Names the whole control (a group). */
  label: string;
  /** Keep the label as the accessible name only. */
  hideLabel?: boolean;
  /** Helper text under the lists; replaced by `error`. */
  hint?: string;
  /** What to fix, short. Announced. */
  error?: string;
  /** Every item, in display order. */
  options: readonly TransferOption[];
  /** Values in the right ("chosen") list. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** The new right list, in `options` order. */
  onValueChange?: (values: string[]) => void;
  /** Left and right list titles (default: the theme's `transferSource`, `transferTarget`). */
  titles?: readonly [string, string];
  /** A search box per list, accent-insensitive. */
  searchable?: boolean;
  /** Height of each list's scroller, px (default: 6.5 rows). */
  listHeight?: number;
  disabled?: boolean;
  /** Layout only. */
  className?: string;
}

/** Above this many rows a list renders only the rows in view. */
const VIRTUAL_THRESHOLD = 100;

/**
 * Two lists — what is left, what is chosen — with search and buttons that move the ticked items across. Side by
 * side from `sm`, stacked below. Spec: docs/components/transfer.md.
 */
export function Transfer({
  label,
  hideLabel = false,
  hint,
  error,
  options,
  value,
  defaultValue,
  onValueChange,
  titles,
  searchable = true,
  listHeight,
  disabled = false,
  className,
}: TransferProps) {
  const id = useId();
  const s = useStrings();
  const [own, setOwn] = useState<readonly string[]>(defaultValue ?? []);
  const chosen = value ?? own;
  const [ticked, setTicked] = useState<[ReadonlySet<string>, ReadonlySet<string>]>([new Set(), new Set()]);
  const [announce, setAnnounce] = useState("");
  const [sourceTitle, targetTitle] = titles ?? [s.transferSource, s.transferTarget];
  const invalid = !!error;

  const sides = useMemo(() => {
    const set = new Set(chosen);
    return [options.filter((o) => !set.has(o.value)), options.filter((o) => set.has(o.value))] as const;
  }, [options, chosen]);

  function commit(next: readonly string[]) {
    const set = new Set(next);
    const ordered = options.filter((o) => set.has(o.value)).map((o) => o.value);
    if (value === undefined) setOwn(ordered);
    onValueChange?.(ordered);
    setAnnounce(formatString(s.selectedCount, { count: ordered.length }));
  }

  function move(from: 0 | 1) {
    const moving = ticked[from];
    if (from === 0) commit([...chosen, ...moving]);
    else commit(chosen.filter((v) => !moving.has(v)));
    setTicked((t) => (from === 0 ? [new Set(), t[1]] : [t[0], new Set()]));
  }

  const setSide = (side: 0 | 1, next: ReadonlySet<string>) => setTicked((t) => (side === 0 ? [next, t[1]] : [t[0], next]));
  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const list = (side: 0 | 1) => (
    <TransferList
      title={side === 0 ? sourceTitle : targetTitle}
      items={sides[side]}
      ticked={ticked[side]}
      onTickedChange={(next) => setSide(side, next)}
      searchable={searchable}
      listHeight={listHeight}
      disabled={disabled}
    />
  );

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span id={`${id}-label`} className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        className="flex min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center"
      >
        {list(0)}
        <div className="flex shrink-0 flex-row justify-center gap-2 sm:flex-col">
          <IconButton
            variant="secondary"
            size="sm"
            label={formatString(s.moveTo, { list: targetTitle })}
            disabled={disabled || ticked[0].size === 0}
            onClick={() => move(0)}
            icon={
              <>
                <ChevronDownIcon aria-hidden className="sm:hidden" />
                <ChevronRightIcon aria-hidden className="hidden sm:block" />
              </>
            }
          />
          <IconButton
            variant="secondary"
            size="sm"
            label={formatString(s.moveTo, { list: sourceTitle })}
            disabled={disabled || ticked[1].size === 0}
            onClick={() => move(1)}
            icon={
              <>
                <ChevronDownIcon aria-hidden className="rotate-180 sm:hidden" />
                <ChevronLeftIcon aria-hidden className="hidden sm:block" />
              </>
            }
          />
        </div>
        {list(1)}
      </div>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
      {!invalid && hint && (
        <p id={`${id}-hint`} className={cn(fieldHint, "mt-1.5")}>
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {invalid && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function TransferList({
  title,
  items,
  ticked,
  onTickedChange,
  searchable,
  listHeight,
  disabled,
}: {
  title: string;
  items: readonly TransferOption[];
  ticked: ReadonlySet<string>;
  onTickedChange: (next: ReadonlySet<string>) => void;
  searchable: boolean;
  listHeight?: number;
  disabled: boolean;
}) {
  const s = useStrings();
  const [query, setQuery] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useMemo(() => (query.trim() ? items.filter((o) => textMatches(o.label, query)) : items), [items, query]);
  const virtual = shown.length > VIRTUAL_THRESHOLD;
  const height = listHeight ?? tokens.size.hit * 6.5;
  const win = useRowWindow({ count: shown.length, estimate: tokens.size.hit, ref: scroller, enabled: virtual, fallbackHeight: height });

  const enabled = shown.filter((o) => !o.disabled && !disabled);
  const count = enabled.filter((o) => ticked.has(o.value)).length;
  const all = enabled.length > 0 && count === enabled.length;
  const toggle = (v: string, on: boolean) => {
    const next = new Set(ticked);
    if (on) next.add(v);
    else next.delete(v);
    onTickedChange(next);
  };
  const toggleAll = (on: boolean) => {
    const next = new Set(ticked);
    for (const o of enabled) {
      if (on) next.add(o.value);
      else next.delete(o.value);
    }
    onTickedChange(next);
  };

  return (
    <div role="group" aria-label={title} className="flex min-w-0 flex-1 flex-col rounded-lg border border-rule bg-paper-card">
      <div className="flex items-center gap-2 border-b border-rule px-3">
        <Checkbox
          label={<span className="sr-only">{s.selectAll}</span>}
          checked={all}
          indeterminate={count > 0 && !all}
          disabled={disabled || enabled.length === 0}
          onCheckedChange={toggleAll}
          className="shrink-0 gap-0"
        />
        <span aria-hidden className="min-w-0 flex-1 truncate text-label text-ink">
          {title}
        </span>
        <span aria-hidden className="shrink-0 text-small text-ink-faint tabular-nums">
          {ticked.size > 0 ? `${ticked.size}/${items.length}` : items.length}
        </span>
      </div>
      {searchable && (
        <div className="border-b border-rule p-2">
          <SearchField size="sm" value={query} onValueChange={setQuery} disabled={disabled} />
        </div>
      )}
      <div ref={scroller} className="overflow-y-auto overscroll-contain px-3" style={{ height }}>
        {shown.length === 0 && query.trim() !== "" && <p className="py-3 text-small text-ink-faint">{s.noResults}</p>}
        <div style={virtual ? { paddingTop: win.before, paddingBottom: win.after } : undefined}>
          {shown.slice(win.start, win.end).map((o) => (
            <div key={o.value} ref={virtual ? win.measure : undefined}>
              <Checkbox
                label={<Highlighted label={o.label} query={query} />}
                description={o.description}
                checked={ticked.has(o.value)}
                disabled={disabled || o.disabled}
                onCheckedChange={(on) => toggle(o.value, on)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
