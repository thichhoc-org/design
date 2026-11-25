"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Select as BaseSelect } from "@base-ui/react/select";
import { tokens } from "@thichhoc-org/tokens";
import { useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { Highlighted } from "./autocomplete.js";
import { fieldError, fieldHint, fieldLabel, focusRing, hitPadY, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { chipClass, chipMoreClass, chipRemoveClass } from "./field-chips.js";
import { FieldFrame, fieldButton, FieldShell, type FieldSize, type FieldVariant } from "./field.js";
import { CheckIcon, ChevronDownIcon, ClearIcon, CloseIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { formatString } from "./strings.js";
import { useRowWindow } from "./table-utils.js";
import { textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
  /** Options with the same group are listed together under this heading, in order of first appearance. */
  group?: string;
  /** A second line in the menu. */
  description?: string;
}

interface SelectCommonProps<T extends string> {
  /** Visible label above the field, also its accessible name. */
  label: string;
  /** Keep the label as the accessible name only (a FormField draws it). */
  hideLabel?: boolean;
  options: readonly SelectOption<T>[];
  /** Shown while nothing is chosen ("Chọn lớp"). */
  placeholder?: string;
  /** Helper text under the field; replaced by `error`. */
  hint?: ReactNode;
  /** What to fix, short. Marks the field invalid and is announced. */
  error?: string;
  size?: FieldSize;
  variant?: FieldVariant;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submitted with a form under this name. */
  name?: string;
  /** An input in the field filters the options, accent-insensitive. On with `creatable` or `onSearch`. */
  searchable?: boolean;
  /** Offer "Thêm “…”" when the text matches no label. `multiple` + `creatable` = tags mode (free values). */
  creatable?: boolean;
  /** Turns typed text into a value (the app adds the option). Default: the text itself. */
  onCreate?: (label: string) => T | void;
  /** Async: fetch and replace `options` as the text changes; the server filters (`filter` is off). */
  onSearch?: (query: string) => void;
  /** Spinner in the field; the menu says "loading". */
  loading?: boolean;
  /** Accent-insensitive by default; `null` shows `options` as given. */
  filter?: ((option: SelectOption<T>, query: string) => boolean) | null;
  /** Shown when nothing matches (default: the theme's `noResults`). */
  emptyText?: string;
  /** Render only the rows in view. Default: on above 100 options (a plain Select then becomes searchable). */
  virtualized?: boolean;
  /** Layout only, applied to the outer wrapper. */
  className?: string;
}

interface SingleSelectBase<T extends string> extends SelectCommonProps<T> {
  multiple?: false;
  /** Controlled value; `null` = nothing chosen. */
  value?: T | null;
  defaultValue?: T | null;
  maxTags?: never;
}

/** One value, never cleared: `onValueChange` always gets a value (the v0.1 signature). */
export interface PlainSingleSelectProps<T extends string = string> extends SingleSelectBase<T> {
  clearable?: false;
  onValueChange?: (value: T) => void;
}

/** One value with a clear button: `onValueChange` gets `null` when cleared. */
export interface ClearableSingleSelectProps<T extends string = string> extends SingleSelectBase<T> {
  clearable: true;
  onValueChange?: (value: T | null) => void;
}

/** One value. */
export type SingleSelectProps<T extends string = string> = PlainSingleSelectProps<T> | ClearableSingleSelectProps<T>;

/** Several values, shown as chips. */
export interface MultipleSelectProps<T extends string = string> extends SelectCommonProps<T> {
  multiple: true;
  /** A clear button while something is chosen. */
  clearable?: boolean;
  value?: readonly T[];
  defaultValue?: readonly T[];
  onValueChange?: (value: T[]) => void;
  /** Chips beyond it collapse into "+n". */
  maxTags?: number;
}

export type SelectProps<T extends string = string> = SingleSelectProps<T> | MultipleSelectProps<T>;

/** Above this many options a Select renders only the rows in view. */
const VIRTUAL_THRESHOLD = 100;

/**
 * A labelled choice field with its own menu (not the OS one). The plain single choice is Base UI `Select`
 * (Enter / Space / ↓ open, ↑↓ move, Enter picks, Esc closes); search, multiple, tags and creatable are Base UI
 * `Combobox` with an input in the field. Spec: docs/components/select.md.
 */
export function Select<T extends string = string>(props: SelectProps<T>) {
  const virtual = props.virtualized ?? props.options.length > VIRTUAL_THRESHOLD;
  if (props.multiple || props.searchable || props.creatable || props.onSearch || virtual) {
    return <ComboSelect {...props} virtual={virtual} />;
  }
  return <PlainSelect {...props} />;
}

const triggerHeights: Record<FieldSize, string> = { sm: "h-control-sm", md: "h-control-md", lg: "h-control-lg" };
const triggerPadX: Record<FieldSize, string> = { sm: "px-2.5", md: "px-3", lg: "px-4" };
const chipRowHeights: Record<FieldSize, string> = {
  sm: "min-h-[calc(var(--control-sm)-2px)]",
  md: "min-h-[calc(var(--control-md)-2px)]",
  lg: "min-h-[calc(var(--control-lg)-2px)]",
};

/** A menu row of the combobox modes: hit tall, highlighted paper-shade, chosen accent + check. */
const comboOptionClass = cn(
  "flex min-h-hit cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-body outline-none select-none",
  "data-highlighted:bg-paper-shade data-selected:font-semibold data-selected:text-accent",
  "data-disabled:cursor-not-allowed data-disabled:opacity-45",
);

const groupLabelClass = "block px-3 pt-2 pb-1 text-small font-semibold text-ink-faint select-none";

/** Options grouped by `group`, in order of first appearance; ungrouped options form a group without a heading. */
function groupOptions<O extends { group?: string }>(options: readonly O[]): { value: string; items: O[] }[] {
  const groups = new Map<string, O[]>();
  for (const o of options) {
    const key = o.group ?? "";
    const list = groups.get(key);
    if (list) list.push(o);
    else groups.set(key, [o]);
  }
  return [...groups].map(([value, items]) => ({ value, items }));
}

/** The plain single choice: Base UI Select, as v0.1 plus groups, sizes, variants and a clear button. */
function PlainSelect<T extends string>({
  label,
  hideLabel = false,
  options,
  placeholder,
  hint,
  error,
  size = "md",
  variant = "outlined",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  clearable = false,
  className,
}: SingleSelectProps<T>) {
  const id = useId();
  const s = useStrings();
  const invalid = !!error;
  const describedBy = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const [inner, setInner] = useState<T | null>(defaultValue ?? null);
  const current = value === undefined ? inner : value;
  const grouped = options.some((o) => o.group !== undefined);

  function change(next: T | null) {
    if (value === undefined) setInner(next);
    // null only comes from the clear button, which only a clearable Select (typed `T | null`) shows.
    (onValueChange as ((v: T | null) => void) | undefined)?.(next);
  }

  const item = (o: SelectOption<T>) => (
    <BaseSelect.Item
      key={o.value}
      value={o.value}
      label={o.label}
      disabled={o.disabled}
      className={cn(
        "flex min-h-hit cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-body outline-none select-none",
        "data-highlighted:bg-paper-shade data-selected:font-semibold data-selected:text-accent",
        "data-disabled:cursor-not-allowed data-disabled:opacity-45",
      )}
    >
      {o.description ? (
        <span className="flex min-w-0 flex-1 flex-col">
          <BaseSelect.ItemText className="min-w-0 truncate">{o.label}</BaseSelect.ItemText>
          <span className="text-small font-normal text-ink-faint">{o.description}</span>
        </span>
      ) : (
        <BaseSelect.ItemText className="min-w-0 flex-1 truncate">{o.label}</BaseSelect.ItemText>
      )}
      <BaseSelect.ItemIndicator className="flex shrink-0 text-accent">
        <CheckIcon aria-hidden className="size-icon" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );

  const showClear = clearable && current !== null && !disabled && !readOnly;
  return (
    <BaseSelect.Root<T>
      items={options}
      value={current}
      onValueChange={(v) => {
        if (v !== null) change(v);
      }}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      name={name}
    >
      <div className={cn("flex min-w-0 flex-col", className)}>
        <BaseSelect.Label className={cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5")}>{label}</BaseSelect.Label>
        <div className="relative flex min-w-0">
          <BaseSelect.Trigger
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              "group flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border text-left text-body text-ink",
              triggerHeights[size],
              triggerPadX[size],
              size === "sm" && cn("relative", hitPadY),
              showClear && "pe-20",
              transitionColors,
              focusRing,
              invalid
                ? "border-danger"
                : cn(
                    variant === "outlined" ? "border-rule-strong" : "border-transparent",
                    variant === "filled" && "hover:border-rule-strong",
                    "focus-visible:border-accent data-popup-open:border-accent",
                  ),
              variant === "outlined" ? "bg-paper-card" : variant === "filled" ? "bg-paper-shade" : "bg-transparent",
              "data-readonly:cursor-default data-readonly:bg-paper-shade",
              "data-disabled:cursor-not-allowed data-disabled:border-rule data-disabled:bg-paper-shade data-disabled:text-ink-faint",
            )}
          >
            <BaseSelect.Value
              placeholder={placeholder}
              className="min-w-0 flex-1 truncate data-placeholder:text-ink-faint"
            />
            <BaseSelect.Icon className="flex shrink-0 text-ink-faint transition-transform duration-(--duration-fast) ease-standard group-data-popup-open:rotate-180">
              <ChevronDownIcon aria-hidden className="size-icon" />
            </BaseSelect.Icon>
          </BaseSelect.Trigger>
          {showClear && (
            <button
              type="button"
              aria-label={s.clear}
              className={cn(fieldButton, "absolute end-10 top-1/2 -translate-y-1/2 [&_svg]:size-icon")}
              onClick={() => change(null)}
            >
              <ClearIcon aria-hidden />
            </button>
          )}
        </div>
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
      <BaseSelect.Portal>
        <BaseSelect.Positioner alignItemWithTrigger={false} side="bottom" align="start" sideOffset={tokens.space.unit} className="z-50 outline-none">
          <BaseSelect.Popup
            className={cn(
              "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            <BaseSelect.List className="outline-none">
              {grouped
                ? groupOptions(options).map((g) => (
                    <BaseSelect.Group key={g.value} className="block">
                      {g.value && <BaseSelect.GroupLabel className={groupLabelClass}>{g.value}</BaseSelect.GroupLabel>}
                      {g.items.map(item)}
                    </BaseSelect.Group>
                  ))
                : options.map(item)}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

/** What the combobox lists: an option, or the "add what was typed" row. */
interface Item<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
  group?: string;
  description?: string;
  /** The typed text, on the create row only. */
  create?: string;
}

/** The create row's value: no option can have it. */
const CREATE = "\u0000create";

function defaultFilter(option: SelectOption<string>, query: string) {
  return textMatches(option.label, query);
}

/** Search, multiple, tags and creatable: Base UI Combobox with an input in the field. */
function ComboSelect<T extends string>(props: SelectProps<T> & { virtual: boolean }) {
  const {
    label,
    hideLabel,
    options,
    placeholder,
    hint,
    error,
    size = "md",
    variant = "outlined",
    disabled = false,
    readOnly = false,
    required,
    name,
    creatable = false,
    onCreate,
    onSearch,
    loading = false,
    emptyText,
    clearable = false,
    className,
    virtual,
  } = props;
  const multiple = props.multiple === true;
  const filter = onSearch ? null : props.filter === undefined ? defaultFilter : props.filter;
  const s = useStrings();
  const [innerSingle, setInnerSingle] = useState<T | null>(props.multiple ? null : (props.defaultValue ?? null));
  const [innerMany, setInnerMany] = useState<readonly T[]>(props.multiple ? (props.defaultValue ?? []) : []);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const scrollTo = useRef<((index: number) => void) | null>(null);

  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const single = props.multiple ? null : props.value === undefined ? innerSingle : props.value;
  const values: readonly T[] = props.multiple ? (props.value ?? innerMany) : single === null ? [] : [single];
  // Values not among the options (tags) show as their own text.
  const selectedItems: Item<T>[] = values.map((v) => byValue.get(v) ?? { value: v, label: v });
  const selectedLabel = multiple ? undefined : selectedItems[0]?.label;
  // A single searchable field shows the chosen label; the list is not filtered by it.
  const activeQuery = query === selectedLabel ? "" : query;

  const trimmed = activeQuery.trim();
  const folded = trimmed.toLocaleLowerCase("vi");
  const exact = options.some((o) => o.label.trim().toLocaleLowerCase("vi") === folded);
  const createText = creatable && trimmed !== "" && !exact ? trimmed : null;
  const grouped = options.some((o) => o.group !== undefined);
  const flat = virtual && !grouped;

  const items = useMemo(() => {
    const base: Item<T>[] = options.map((o) => ({ ...o }));
    const create: Item<T> | null =
      createText === null ? null : { value: CREATE as T, label: formatString(s.createOption, { label: createText }), create: createText };
    if (grouped) {
      const groups = groupOptions(base);
      return create ? [{ value: "", items: [create] }, ...groups] : groups;
    }
    return create ? [create, ...base] : base;
  }, [options, grouped, createText, s.createOption]);

  function commit(next: T[]) {
    if (props.multiple) {
      if (props.value === undefined) setInnerMany(next);
      props.onValueChange?.(next);
    } else {
      const v = next[0] ?? null;
      if (props.value === undefined) setInnerSingle(v);
      // null only comes from clearing, which only a clearable Select (typed `T | null`) does.
      (props.onValueChange as ((value: T | null) => void) | undefined)?.(v);
    }
  }

  function change(next: Item<T> | Item<T>[] | null) {
    const list = next === null ? [] : Array.isArray(next) ? next : [next];
    const out: T[] = [];
    for (const i of list) {
      let v = i.value;
      if (i.create !== undefined) {
        const made = onCreate?.(i.create);
        v = (made === undefined ? i.create : made) as T;
      }
      if (!out.includes(v)) out.push(v);
    }
    if (multiple || next === null) setQuery("");
    commit(out);
  }

  const filtering = !!filter && trimmed !== "";
  const matches = (i: Item<T>) => i.create !== undefined || !filter || trimmed === "" || filter(i as SelectOption<T>, activeQuery);

  const invalid = !!error;
  const shownChips = props.multiple && props.maxTags !== undefined ? selectedItems.slice(0, props.maxTags) : selectedItems;
  const hiddenChips = selectedItems.length - shownChips.length;
  const editable = !disabled && !readOnly;
  const empty = loading ? s.loading : (emptyText ?? s.noResults);

  const input = (
    <BaseCombobox.Input
      placeholder={multiple && values.length > 0 ? undefined : placeholder}
      aria-invalid={invalid || undefined}
      className={cn(
        "relative min-w-16 flex-1 bg-transparent text-body text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed",
        multiple ? "h-7" : "h-full",
      )}
    />
  );

  const renderItem = (item: Item<T>, index?: number, measure?: (el: HTMLElement | null) => void, count?: number) => (
    <BaseCombobox.Item
      key={item.create !== undefined ? CREATE : item.value}
      value={item}
      index={index}
      ref={measure}
      aria-setsize={count}
      aria-posinset={index === undefined ? undefined : index + 1}
      disabled={item.disabled}
      className={comboOptionClass}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("min-w-0", index === undefined ? "line-clamp-2" : "truncate")}>
          {item.create !== undefined ? item.label : <Highlighted label={item.label} query={activeQuery} on={filtering} />}
        </span>
        {item.description && index === undefined && <span className="text-small font-normal text-ink-faint">{item.description}</span>}
      </span>
      <BaseCombobox.ItemIndicator className="flex shrink-0 text-accent">
        <CheckIcon aria-hidden className="size-icon" />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  );

  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} disabled={disabled} name={name} className={className}>
      <BaseCombobox.Root<Item<T>, boolean>
        items={items}
        multiple={multiple}
        value={(multiple ? selectedItems : (selectedItems[0] ?? null)) as never}
        onValueChange={(next) => change(next as unknown as Item<T> | Item<T>[] | null)}
        inputValue={query}
        onInputValueChange={(q, details) => {
          setQuery(q);
          if (details.reason !== "item-press") onSearch?.(q);
        }}
        open={open}
        onOpenChange={setOpen}
        filter={(item: Item<T>) => matches(item)}
        isItemEqualToValue={(a, b) => a.value === b.value}
        itemToStringLabel={(i) => i.label}
        itemToStringValue={(i) => i.value}
        virtualized={flat}
        autoHighlight={trimmed !== ""}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
        onItemHighlighted={(_, d) => {
          if (flat && d.reason === "keyboard" && d.index >= 0) queueMicrotask(() => scrollTo.current?.(d.index));
        }}
      >
        <FieldFrame
          size={size}
          variant={variant}
          invalid={invalid}
          disabled={disabled}
          readOnly={readOnly}
          multiline={multiple}
          busy={loading}
          suffix={
            <span className="flex items-center gap-1">
              {loading && <Spinner size="sm" />}
              {clearable && values.length > 0 && editable && (
                <BaseCombobox.Clear aria-label={s.clear} className={fieldButton}>
                  <ClearIcon aria-hidden />
                </BaseCombobox.Clear>
              )}
              <BaseCombobox.Trigger tabIndex={-1} aria-label={label} className={cn(fieldButton, "group")}>
                <ChevronDownIcon
                  aria-hidden
                  className="transition-transform duration-(--duration-fast) ease-standard group-data-popup-open:rotate-180"
                />
              </BaseCombobox.Trigger>
            </span>
          }
        >
          {multiple ? (
            <BaseCombobox.Chips className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-1 py-1", chipRowHeights[size])}>
              {shownChips.map((item) => (
                <BaseCombobox.Chip key={item.value} className={chipClass} aria-label={item.label}>
                  <span className="min-w-0 truncate">{item.label}</span>
                  {editable && (
                    <BaseCombobox.ChipRemove aria-label={formatString(s.removeItem, { label: item.label })} className={chipRemoveClass}>
                      <CloseIcon aria-hidden />
                    </BaseCombobox.ChipRemove>
                  )}
                </BaseCombobox.Chip>
              ))}
              {hiddenChips > 0 && (
                <span className={chipMoreClass} aria-label={formatString(s.selectedCount, { count: selectedItems.length })}>
                  +{hiddenChips}
                </span>
              )}
              {input}
            </BaseCombobox.Chips>
          ) : (
            input
          )}
        </FieldFrame>
        <ResultCount query={open ? trimmed : ""} loading={loading} />
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner sideOffset={tokens.space.unit} className="z-50 outline-none">
            <BaseCombobox.Popup
              className={cn(
                "w-(--anchor-width) max-w-(--available-width) rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
                !flat && "max-h-[min(var(--available-height),calc(var(--hit)*6.5))] overflow-y-auto overscroll-contain",
                "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
                "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
              )}
            >
              {empty !== "" && (
                <BaseCombobox.Empty className="empty:hidden">
                  <div className="px-3 py-2.5 text-small text-ink-faint">{empty}</div>
                </BaseCombobox.Empty>
              )}
              <BaseCombobox.List className="outline-none">
                {flat ? (
                  <VirtualList<T> open={open} scrollTo={scrollTo} render={renderItem} />
                ) : grouped ? (
                  (group: { value: string; items: Item<T>[] }) => (
                    <BaseCombobox.Group key={group.value || CREATE} items={group.items} className="block">
                      {group.value && <BaseCombobox.GroupLabel className={groupLabelClass}>{group.value}</BaseCombobox.GroupLabel>}
                      <BaseCombobox.Collection>{(item: Item<T>) => renderItem(item)}</BaseCombobox.Collection>
                    </BaseCombobox.Group>
                  )
                ) : (
                  (item: Item<T>) => renderItem(item)
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </FieldShell>
  );
}

/** "3 kết quả", announced politely after typing. */
function ResultCount({ query, loading }: { query: string; loading: boolean }) {
  const s = useStrings();
  const count = BaseCombobox.useFilteredItems<unknown>().length;
  return (
    <span aria-live="polite" className="sr-only">
      {query && !loading ? formatString(s.resultCount, { count }) : ""}
    </span>
  );
}

/** The rows in view of a long, flat list (one line per row, `hit` tall), each told its index. */
function VirtualList<T extends string>({
  open,
  scrollTo,
  render,
}: {
  open: boolean;
  scrollTo: RefObject<((index: number) => void) | null>;
  render: (item: Item<T>, index: number, measure: (el: HTMLElement | null) => void, count: number) => ReactNode;
}) {
  const filtered = BaseCombobox.useFilteredItems<Item<T>>();
  const ref = useRef<HTMLDivElement>(null);
  const rowHeight = tokens.size.hit;
  const win = useRowWindow({ count: filtered.length, estimate: rowHeight, ref, enabled: open, fallbackHeight: rowHeight * 6.5 });
  scrollTo.current = win.scrollToIndex;
  if (filtered.length === 0) return null;
  return (
    <div
      role="presentation"
      ref={ref}
      className="max-h-[min(var(--available-height),calc(var(--hit)*6.5))] overflow-y-auto overscroll-contain"
    >
      <div role="presentation" style={{ paddingTop: win.before, paddingBottom: win.after }}>
        {filtered.slice(win.start, win.end).map((item, i) => render(item, win.start + i, win.measure, filtered.length))}
      </div>
    </div>
  );
}
