"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { Highlighted, optionClass, popupClass } from "./autocomplete.js";
import { cn } from "./cn.js";
import { textMatches } from "./text-match.js";
import { useStrings } from "./theme-provider.js";
import { TextFieldBase, type TextFieldProps } from "./text-field.js";

/** Someone or something to mention. Inserted as trigger + `value` ("@lan.anh"). */
export interface MentionOption {
  value: string;
  label: string;
  description?: string;
}

export interface MentionsProps
  extends Omit<
    TextFieldProps,
    "type" | "multiline" | "autosize" | "prefix" | "suffix" | "addonBefore" | "addonAfter" | "clearable" | "size"
  > {
  /** One list per trigger: `{ "@": people, "#": topics }`. Any single character can be a trigger. */
  sources: Readonly<Record<string, readonly MentionOption[]>>;
  /** The query after a trigger changed; replace `sources[trigger]` for async lists. */
  onSearch?: (trigger: string, query: string) => void;
  /** After an option was inserted. */
  onMention?: (trigger: string, option: MentionOption) => void;
  /** The popup says "loading". */
  loading?: boolean;
  /** Accent-insensitive by default; `null` shows the source as given. */
  filter?: ((option: MentionOption, query: string) => boolean) | null;
}

interface Query {
  trigger: string;
  /** Index of the trigger character. */
  start: number;
  query: string;
}

/** The open query at `caret`: a trigger at the start or after whitespace, then no whitespace up to the caret. */
export function findMentionQuery(text: string, caret: number, triggers: readonly string[]): Query | null {
  for (let i = caret - 1; i >= 0; i--) {
    const ch = text[i]!;
    if (/\s/.test(ch)) return null;
    if (triggers.includes(ch) && (i === 0 || /\s/.test(text[i - 1]!))) {
      return { trigger: ch, start: i, query: text.slice(i + 1, caret) };
    }
  }
  return null;
}

const defaultFilter = (o: MentionOption, q: string) => textMatches(`${o.label} ${o.value}`, q);

/** A multiline field where `@` / `#` suggest people and topics. Spec: docs/components/mentions.md. */
export function Mentions({
  sources,
  onSearch,
  onMention,
  loading = false,
  filter = defaultFilter,
  value,
  defaultValue,
  onValueChange,
  rows = 2,
  maxRows = 8,
  onKeyDown,
  onSelect,
  onBlur,
  ref,
  ...rest
}: MentionsProps) {
  const s = useStrings();
  const id = useId();
  const listId = `${id}-list`;
  const [inner, setInner] = useState(defaultValue ?? "");
  const text = value ?? inner;
  const [caret, setCaret] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const pendingCaret = useRef<number | null>(null);
  const triggers = useMemo(() => Object.keys(sources).filter((t) => t.length === 1), [sources]);

  const found = findMentionQuery(text, caret, triggers);
  const key = found ? `${found.trigger}${found.start}:${found.query}` : null;
  const open = !!found && key !== dismissed;
  const list = useMemo(() => {
    if (!found) return [];
    const all = sources[found.trigger] ?? [];
    return filter ? all.filter((o) => filter(o, found.query)) : [...all];
  }, [found?.trigger, found?.query, sources, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const searchKey = found ? `${found.trigger}\u0000${found.query}` : "";
  useEffect(() => {
    if (found) onSearch?.(found.trigger, found.query);
    setActive(0);
  }, [searchKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const at = pendingCaret.current;
    if (at === null || !area.current) return;
    pendingCaret.current = null;
    area.current.setSelectionRange(at, at);
    setCaret(at);
  }, [text]);

  function change(next: string) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  function insert(option: MentionOption) {
    if (!found) return;
    const piece = `${found.trigger}${option.value} `;
    const next = text.slice(0, found.start) + piece + text.slice(caret).replace(/^\s/, "");
    pendingCaret.current = found.start + piece.length;
    change(next);
    onMention?.(found.trigger, option);
  }

  function keys(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (!open || e.defaultPrevented) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (list.length === 0) return;
      e.preventDefault();
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length);
    } else if ((e.key === "Enter" || e.key === "Tab") && list[active] && !e.nativeEvent.isComposing) {
      e.preventDefault();
      insert(list[active]!);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setDismissed(key);
    }
  }

  const optionId = (i: number) => `${id}-o${i}`;
  const popup = open ? (
    <div className="relative">
      <div id={listId} role="listbox" aria-label={rest.label} className={cn(popupClass, "absolute inset-x-0 top-1 z-50 w-full")}>
        {list.length === 0 ? (
          <div className="px-3 py-2.5 text-small text-ink-faint">{loading ? s.loading : s.noResults}</div>
        ) : (
          list.map((o, i) => (
            <div
              key={o.value}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              data-highlighted={i === active ? "" : undefined}
              className={optionClass}
              // keep the caret in the textarea
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => insert(o)}
            >
              <span className="min-w-0 truncate">
                <Highlighted label={o.label} query={found!.query} />
              </span>
              {o.description && <span className="text-small text-ink-faint">{o.description}</span>}
            </div>
          ))
        )}
      </div>
    </div>
  ) : undefined;

  const track = (el: HTMLInputElement) => setCaret(el.selectionStart ?? el.value.length);

  return (
    <TextFieldBase
      {...rest}
      ref={(el: HTMLInputElement | null) => {
        area.current = el as unknown as HTMLTextAreaElement | null;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      multiline
      autosize
      rows={rows}
      maxRows={maxRows}
      value={text}
      onValueChange={(v) => {
        change(v);
        if (area.current) setCaret(area.current.selectionStart ?? v.length);
      }}
      onSelect={(e) => {
        onSelect?.(e);
        track(e.currentTarget);
      }}
      onKeyDown={keys}
      onBlur={(e) => {
        onBlur?.(e);
        setDismissed(key);
      }}
      role={open ? "combobox" : undefined}
      aria-autocomplete="list"
      aria-expanded={open}
      aria-controls={open ? listId : undefined}
      aria-activedescendant={open && list[active] ? optionId(active) : undefined}
      below={popup}
    />
  );
}
