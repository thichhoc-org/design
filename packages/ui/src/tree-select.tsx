"use client";

import { Popover } from "@base-ui/react/popover";
import { tokens } from "@thichhoc-org/tokens";
import { useId, useMemo, useRef, useState } from "react";

import { fieldError, fieldHint, fieldLabel } from "./classes.js";
import { cn } from "./cn.js";
import { FieldChips } from "./field-chips.js";
import { FieldFrame, fieldButton, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { ChevronDownIcon, ClearIcon, SearchIcon } from "./icons.js";
import { textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";
import { checkStates, indexTree, toggleChecked, TreeView, type TreeItem } from "./tree.js";

/** Checkable: which checked values show and are reported — a fully checked branch for its leaves, leaves only, or both. */
export type TreeSelectCheckedStrategy = "all" | "parent" | "child";

interface TreeSelectBaseProps extends FieldShellProps {
  items: readonly TreeItem[];
  size?: FieldSize;
  variant?: FieldVariant;
  placeholder?: string;
  /** A clear button while something is chosen. */
  clearable?: boolean;
  /** A search box over the tree, accent-insensitive. */
  searchable?: boolean;
  /** Single: `false` makes a branch only open, never be picked. */
  selectableBranches?: boolean;
  onLoadChildren?: (item: TreeItem) => Promise<void>;
  /** Open branches when the menu first opens (default: the ancestors of the value). */
  defaultExpanded?: readonly string[];
  /** Multiple: chips beyond it collapse into "+n". */
  maxTags?: number;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submitted with a form under this name (one hidden input per value). */
  name?: string;
  /** Layout only. */
  className?: string;
}

export interface TreeSelectSingleProps extends TreeSelectBaseProps {
  multiple?: false;
  checkable?: false;
  showCheckedStrategy?: never;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface TreeSelectMultipleProps extends TreeSelectBaseProps {
  /** Several values, chips in the field. Implied by `checkable`. */
  multiple?: boolean;
  /** Checkboxes with the Tree's cascade. */
  checkable?: boolean;
  showCheckedStrategy?: TreeSelectCheckedStrategy;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
}

export type TreeSelectProps =
  | TreeSelectSingleProps
  | (TreeSelectMultipleProps & { multiple: true })
  | (TreeSelectMultipleProps & { checkable: true });

const anyMatch = (list: readonly TreeItem[], query: string): boolean =>
  list.some((it) => textMatches(it.label, query) || anyMatch(it.children ?? [], query));

const heights: Record<FieldSize, string> = { sm: "min-h-control-sm", md: "min-h-control-md", lg: "min-h-control-lg" };

/**
 * A labelled field whose menu is a Tree: one node, several, or checked branches. Base UI Popover.
 * Spec: docs/components/tree-select.md.
 */
export function TreeSelect(props: TreeSelectProps) {
  const {
    label,
    hideLabel = false,
    hint,
    error,
    items,
    size = "md",
    variant = "outlined",
    placeholder,
    clearable = false,
    searchable = true,
    selectableBranches = true,
    onLoadChildren,
    defaultExpanded,
    maxTags,
    disabled = false,
    readOnly = false,
    required,
    name,
    className,
  } = props;
  const multi = !!(props.multiple || props.checkable);
  const checkable = !!props.checkable;
  const strategy: TreeSelectCheckedStrategy = (multi && (props as TreeSelectMultipleProps).showCheckedStrategy) || "parent";
  const s = useStrings();
  const id = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const index = useMemo(() => indexTree(items), [items]);

  const toList = (v: string | readonly string[] | null | undefined): string[] =>
    v == null ? [] : typeof v === "string" ? [v] : [...v];
  const [inner, setInner] = useState<string[]>(() => toList(props.defaultValue));
  const values = props.value !== undefined ? toList(props.value) : inner;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<readonly string[]>(() => {
    if (defaultExpanded) return defaultExpanded;
    const out = new Set<string>();
    for (const v of values) for (let p = index.get(v)?.parent ?? null; p !== null; p = index.get(p)?.parent ?? null) out.add(p);
    return [...out];
  });

  function commit(next: string[]) {
    if (props.value === undefined) setInner(next);
    if (multi) (props.onValueChange as ((v: string[]) => void) | undefined)?.(next);
    else (props.onValueChange as ((v: string | null) => void) | undefined)?.(next[0] ?? null);
  }

  /** Checkable: every checked value (leaves and fully checked branches) → the ones the strategy reports. */
  function byStrategy(all: string[]): string[] {
    const set = new Set(all);
    if (strategy === "all") return all;
    if (strategy === "child") return all.filter((v) => !index.get(v)?.item.children?.length);
    return all.filter((v) => {
      const parent = index.get(v)?.parent;
      return parent == null || !set.has(parent);
    });
  }
  const allChecked = useMemo(() => {
    if (!checkable) return values;
    const out: string[] = [];
    for (const [v, st] of checkStates(items, values)) if (st === "checked") out.push(v);
    return out;
  }, [checkable, items, values]);

  const labelOf = (v: string) => index.get(v)?.item.label ?? v;
  const interactive = !disabled && !readOnly;
  const invalid = !!error;
  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;

  function remove(v: string) {
    if (checkable) commit(byStrategy(toggleChecked(items, allChecked, v, false)));
    else commit(values.filter((x) => x !== v));
  }

  const focusTree = () => treeRef.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]') ?? null;

  const trigger = (
    <Popover.Trigger
      disabled={disabled}
      render={
        <button
          type="button"
          role="combobox"
          aria-haspopup="tree"
          aria-expanded={open}
          aria-controls={open ? `${id}-tree` : undefined}
          aria-labelledby={multi ? `${id}-label` : `${id}-label ${id}-value`}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-readonly={readOnly || undefined}
          aria-required={required || undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && interactive && !open) {
              e.preventDefault();
              setOpen(true);
            }
            if (e.key === "Backspace" && multi && interactive && values.length > 0) remove(values[values.length - 1]!);
          }}
        />
      }
      className={cn(
        "relative min-w-8 flex-1 self-stretch truncate text-start text-body outline-none",
        interactive ? "cursor-pointer" : "cursor-default",
        disabled && "cursor-not-allowed",
      )}
    >
      <span id={`${id}-value`} className={cn(values.length === 0 && "text-ink-faint")}>
        {multi ? (values.length === 0 ? placeholder : null) : values[0] !== undefined ? labelOf(values[0]) : placeholder}
      </span>
    </Popover.Trigger>
  );

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span
        id={`${id}-label`}
        className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}
        onClick={() => interactive && setOpen(true)}
      >
        {label}
      </span>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          if (next && !interactive) return;
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <div ref={anchor} className="min-w-0">
          <FieldFrame
            size={size}
            variant={variant}
            invalid={invalid}
            disabled={disabled}
            readOnly={readOnly}
            multiline
            frameClassName={cn(heights[size], "items-center py-1", interactive ? "cursor-pointer" : "", open && !invalid && "border-accent")}
            suffix={
              <span className="flex items-center gap-1">
                {clearable && interactive && values.length > 0 && (
                  <button type="button" aria-label={s.clear} className={fieldButton} onClick={() => commit([])}>
                    <ClearIcon aria-hidden />
                  </button>
                )}
                <ChevronDownIcon
                  aria-hidden
                  className={cn("transition-transform duration-(--duration-fast) ease-standard", open && "rotate-180")}
                />
              </span>
            }
          >
            {multi ? (
              <FieldChips
                items={values.map((v) => ({ key: v, label: labelOf(v) }))}
                onRemove={interactive ? remove : undefined}
                maxTags={maxTags}
                disabled={disabled}
              >
                {trigger}
              </FieldChips>
            ) : (
              trigger
            )}
          </FieldFrame>
        </div>
        <Popover.Portal>
          <Popover.Positioner anchor={anchor} side="bottom" align="start" sideOffset={tokens.space.unit} className="z-50 outline-none">
            <Popover.Popup
              initialFocus={() => (searchable ? searchRef.current : focusTree())}
              className={cn(
                "flex w-(--anchor-width) max-w-(--available-width) flex-col rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
                "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
                "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
              )}
            >
              {searchable && (
                <div className="mb-1 flex h-control-sm items-center gap-2 rounded-sm bg-paper-shade px-2.5 text-ink-faint [&_svg]:size-icon-sm">
                  <SearchIcon aria-hidden />
                  <input
                    ref={searchRef}
                    type="search"
                    aria-label={s.search}
                    aria-controls={`${id}-tree`}
                    placeholder={s.search}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        focusTree()?.focus();
                      }
                    }}
                    className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-faint"
                  />
                </div>
              )}
              <div className="max-h-[calc(var(--hit)*6.5)] overflow-y-auto overscroll-contain">
                {query && !anyMatch(items, query) ? (
                  <div className="px-3 py-2.5 text-small text-ink-faint">{s.noResults}</div>
                ) : (
                  <div ref={treeRef}>
                    <TreeView
                      id={`${id}-tree`}
                      label={label}
                      items={items}
                      query={query}
                      expanded={expanded}
                      onExpandedChange={setExpanded}
                      onLoadChildren={onLoadChildren}
                      selectionMode={checkable ? "none" : multi ? "multiple" : "single"}
                      selected={checkable ? undefined : values}
                      onSelectedChange={checkable ? undefined : (v) => commit(multi ? v : v.slice(-1))}
                      checkable={checkable}
                      checked={checkable ? allChecked : undefined}
                      onCheckedChange={checkable ? (all) => commit(byStrategy(all)) : undefined}
                      canSelect={(item) => selectableBranches || multi || !(item.children?.length || item.isLeaf === false)}
                      onPick={() => {
                        if (!multi) {
                          setOpen(false);
                          setQuery("");
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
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
      {name && values.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
    </div>
  );
}
