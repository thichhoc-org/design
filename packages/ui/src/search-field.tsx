"use client";

import { useId, useState } from "react";

import { cn } from "./cn.js";
import { focusRing, hitPadY, transitionColors } from "./classes.js";
import { SearchIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { useStrings } from "./theme-provider.js";
import { TextFieldBase, type TextFieldProps } from "./text-field.js";

export interface SearchFieldProps
  extends Omit<TextFieldProps, "type" | "multiline" | "rows" | "autosize" | "maxRows" | "label"> {
  /** Defaults to the theme's `search` ("Tìm kiếm"), then hidden unless `hideLabel={false}`. */
  label?: string;
  /** Enter, and picking a recent search. Not called on every keystroke. */
  onSearch?: (value: string) => void;
  /** A spinner inside the frame; the field stays editable. */
  loading?: boolean;
  /** Recent searches, shown under the field while it is focused and empty. */
  recent?: readonly string[];
  /** A recent search was picked. Default: fill the field and call `onSearch`. */
  onRecentSelect?: (value: string) => void;
  /** Heading of the recent list (default: the theme's `recentSearches`). */
  recentLabel?: string;
}

/** A search box: icon, clear button, Enter to search, loading and recent searches. Spec: docs/components/search-field.md. */
export function SearchField({
  label,
  hideLabel,
  onSearch,
  loading = false,
  recent,
  onRecentSelect,
  recentLabel,
  clearable = true,
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  className,
  ...rest
}: SearchFieldProps) {
  const s = useStrings();
  const id = useId();
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const [focusInside, setFocusInside] = useState(false);

  function change(next: string) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  const showRecent = !!recent?.length && focusInside && current.length === 0;
  const list = showRecent ? (
    <div className="mt-2 flex flex-col gap-1">
      <span id={`${id}-recent`} className="text-small text-ink-faint">
        {recentLabel ?? s.recentSearches}
      </span>
      <ul aria-labelledby={`${id}-recent`} className="flex flex-wrap gap-2">
        {recent!.map((r) => (
          <li key={r}>
            <button
              type="button"
              className={cn(
                "relative inline-flex h-control-sm cursor-pointer items-center rounded-pill bg-paper-shade px-3 text-small text-ink-soft",
                "hover:text-ink",
                hitPadY,
                transitionColors,
                focusRing,
              )}
              onClick={() => {
                if (onRecentSelect) onRecentSelect(r);
                else {
                  change(r);
                  onSearch?.(r);
                }
              }}
            >
              {r}
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : undefined;

  return (
    <div
      role="search"
      className={cn("min-w-0", className)}
      onFocus={() => setFocusInside(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusInside(false);
      }}
    >
      <TextFieldBase
        {...rest}
        label={label ?? s.search}
        hideLabel={hideLabel ?? label === undefined}
        type="search"
        enterKeyHint="search"
        prefix={<SearchIcon aria-hidden />}
        clearable={clearable}
        value={current}
        onValueChange={change}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSearch?.(current);
          }
        }}
        busy={loading}
        trailing={loading ? <Spinner size="sm" /> : undefined}
        below={list}
        className="[&_input::-webkit-search-cancel-button]:appearance-none"
      />
    </div>
  );
}
