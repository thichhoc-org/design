"use client";

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { tokens } from "@thichhoc-org/tokens";
import { useMemo, useState, type ReactNode, type Ref } from "react";

import { cn } from "./cn.js";
import { controlClass, FieldFrame, fieldButton, FieldShell, type FieldShellProps, type FieldSize, type FieldVariant } from "./field.js";
import { ClearIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { formatString } from "./strings.js";
import { matchRanges, textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";

/** A suggestion: a plain string, or a value with its own label and a second line. */
export type AutocompleteOption = string | { value: string; label?: string; description?: string; disabled?: boolean };

interface Item {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  source: AutocompleteOption;
}

const toItem = (o: AutocompleteOption): Item =>
  typeof o === "string" ? { value: o, label: o, source: o } : { ...o, label: o.label ?? o.value, source: o };

/** The default filter: every word of the query in the label, ignoring case and accents. */
const defaultFilter = (option: AutocompleteOption, query: string) => textMatches(toItem(option).label, query);

export interface AutocompleteProps extends FieldShellProps {
  size?: FieldSize;
  variant?: FieldVariant;
  /** Inside the frame, before the text. */
  prefix?: ReactNode;
  placeholder?: string;
  /** A clear button while there is text. */
  clearable?: boolean;
  /** The candidates. For async options, replace them as the text changes. */
  options: readonly AutocompleteOption[];
  /** The text in the field. */
  value?: string;
  defaultValue?: string;
  /** Every edit, and every pick (with the option's label). Fetch async options here. */
  onValueChange?: (value: string) => void;
  /** Only when an option is picked. */
  onSelect?: (option: AutocompleteOption) => void;
  /** Accent-insensitive by default; `null` shows `options` as given (the server already filtered). */
  filter?: ((option: AutocompleteOption, query: string) => boolean) | null;
  /** Spinner in the frame; the popup says "loading" rather than "no results". */
  loading?: boolean;
  /** Shown when nothing matches (default: the theme's `noResults`); `""` closes the popup instead. */
  emptyText?: string;
  /** Mark the matched part of each option. */
  highlight?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  ref?: Ref<HTMLInputElement>;
  /** Layout only. */
  className?: string;
}

/** `label` with the parts matching `query` wrapped in <mark>. */
export function Highlighted({ label, query, on = true }: { label: string; query: string; on?: boolean }) {
  const ranges = on ? matchRanges(label, query) : [];
  if (ranges.length === 0) return <>{label}</>;
  const parts: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([start, end], i) => {
    if (start > at) parts.push(label.slice(at, start));
    parts.push(
      <mark key={i} className="rounded-sm bg-accent-soft font-semibold text-ink">
        {label.slice(start, end)}
      </mark>,
    );
    at = end;
  });
  if (at < label.length) parts.push(label.slice(at));
  return <>{parts}</>;
}

/** The popup's surface, shared with Mentions. */
export const popupClass = cn(
  "max-h-[min(var(--available-height),calc(var(--hit)*6.5))] w-(--anchor-width) max-w-(--available-width) overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
  "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
);

/** One option row in a suggestion popup, shared with Mentions. */
export const optionClass = cn(
  "flex min-h-hit cursor-pointer flex-col justify-center rounded-sm px-3 py-2 text-body outline-none select-none",
  "data-highlighted:bg-paper-shade data-disabled:cursor-not-allowed data-disabled:opacity-45",
);

/**
 * A text field that suggests matching options as you type; the text stays free. Base UI `Autocomplete`.
 * Spec: docs/components/autocomplete.md.
 */
export function Autocomplete({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  variant = "outlined",
  prefix,
  placeholder,
  clearable = false,
  options,
  value,
  defaultValue,
  onValueChange,
  onSelect,
  filter = defaultFilter,
  loading = false,
  emptyText,
  highlight = true,
  disabled = false,
  readOnly = false,
  required,
  name,
  ref,
  className,
}: AutocompleteProps) {
  const s = useStrings();
  const [inner, setInner] = useState(defaultValue ?? "");
  const query = value ?? inner;
  const items = useMemo(
    () => (filter ? options.filter((o) => filter(o, query)) : options).map(toItem),
    [options, filter, query],
  );
  const empty = loading ? s.loading : (emptyText ?? s.noResults);

  function change(next: string) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} disabled={disabled} name={name} className={className}>
      <BaseAutocomplete.Root<Item>
        items={items}
        filter={null}
        value={query}
        onValueChange={(next, details) => {
          change(next);
          if (details.reason === "item-press") {
            const picked = items.find((i) => i.label === next);
            if (picked) onSelect?.(picked.source);
          }
        }}
        itemToStringValue={(i) => i.label}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
      >
        <FieldFrame
          size={size}
          variant={variant}
          invalid={!!error}
          disabled={disabled}
          readOnly={readOnly}
          prefix={prefix}
          busy={loading}
          suffix={
            loading || (clearable && query && !disabled && !readOnly) ? (
              <span className="flex items-center gap-2">
                {loading && <Spinner size="sm" />}
                {clearable && query && !disabled && !readOnly && (
                  <BaseAutocomplete.Clear aria-label={s.clear} className={fieldButton}>
                    <ClearIcon aria-hidden />
                  </BaseAutocomplete.Clear>
                )}
              </span>
            ) : undefined
          }
        >
          <BaseAutocomplete.Input ref={ref} placeholder={placeholder} className={controlClass()} />
        </FieldFrame>
        <span aria-live="polite" className="sr-only">
          {query && !loading ? formatString(s.resultCount, { count: items.length }) : ""}
        </span>
        <BaseAutocomplete.Portal>
          <BaseAutocomplete.Positioner sideOffset={tokens.space.unit} className="z-50 outline-none">
            <BaseAutocomplete.Popup className={popupClass}>
              {empty !== "" && (
                <BaseAutocomplete.Empty className="empty:hidden">
                  <div className="px-3 py-2.5 text-small text-ink-faint">{empty}</div>
                </BaseAutocomplete.Empty>
              )}
              <BaseAutocomplete.List className="outline-none">
                {(item: Item) => (
                  <BaseAutocomplete.Item key={item.value} value={item} disabled={item.disabled} className={optionClass}>
                    <span className="min-w-0 truncate">
                      <Highlighted label={item.label} query={query} on={highlight} />
                    </span>
                    {item.description && <span className="text-small text-ink-faint">{item.description}</span>}
                  </BaseAutocomplete.Item>
                )}
              </BaseAutocomplete.List>
            </BaseAutocomplete.Popup>
          </BaseAutocomplete.Positioner>
        </BaseAutocomplete.Portal>
      </BaseAutocomplete.Root>
    </FieldShell>
  );
}
