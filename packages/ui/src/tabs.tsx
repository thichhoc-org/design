"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { focusRing, focusRingInset, hitPad, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { IconButton } from "./icon-button.js";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  /** The panel shown while this tab is selected. Omit to drive your own content from `onValueChange`. */
  content?: ReactNode;
  disabled?: boolean;
  /** Shows a close button (with `onClose` on Tabs); Delete closes the focused tab too. */
  closable?: boolean;
}

/**
 * `underline`: a line under the selected tab, for page sections. `pill`: a filled pill, for compact switches.
 * `card`: bordered tabs joined to a bordered panel, for a set of open documents.
 */
export type TabsVariant = "underline" | "pill" | "card";

/**
 * Which panels are mounted: `selected` only (leaving a tab drops its state), `visited` (each from its first visit
 * on, keeping state — lazy) or `all` from the start.
 */
export type TabsPanelMount = "selected" | "visited" | "all";

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[];
  variant?: TabsVariant;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** Accessible name of the tab list. */
  label?: string;
  /** Close a `closable` tab: remove it from `items` and pick the next value. */
  onClose?: (value: T) => void;
  /** Shows a "+" button after the last tab. */
  onAdd?: () => void;
  /** Name of the "+" button. Default: strings `addTab`. */
  addLabel?: string;
  panelMount?: TabsPanelMount;
  /** Layout only. */
  className?: string;
}

const tabVariants: Record<TabsVariant, string> = {
  underline: cn(
    "relative h-control-md px-3 text-ink-soft hover:text-ink data-active:text-accent",
    // the selected line, 2 high, inside the tab so it sits on the list's rule
    "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-pill after:bg-transparent data-active:after:bg-accent",
  ),
  pill: "h-control-sm rounded-pill px-4 text-ink-soft hover:text-ink data-active:bg-accent-soft data-active:text-accent",
  card: cn(
    "h-control-md rounded-t-md border border-rule bg-paper-shade px-4 text-ink-soft hover:text-ink",
    "data-active:border-b-paper-card data-active:bg-paper-card data-active:text-ink",
  ),
};

const listVariants: Record<TabsVariant, string> = {
  underline: "border-b border-rule",
  pill: "gap-1",
  // the rule under the cards: an inset line the selected card's own background covers
  card: "gap-1 shadow-[inset_0_-1px_0_var(--rule)]",
};

/** Room for the close button inside the tab's end padding. */
const closablePad: Record<TabsVariant, string> = { underline: "pe-9", pill: "pe-10", card: "pe-10" };

const text = (label: ReactNode, fallback: string) => (typeof label === "string" || typeof label === "number" ? String(label) : fallback);

/**
 * Tabs switch between panels of one page. Arrow keys move, Enter / Space select; the list scrolls sideways when it
 * overflows. Spec: docs/components/tabs.md.
 */
export function Tabs<T extends string = string>({
  items,
  variant = "underline",
  value,
  defaultValue,
  onValueChange,
  label,
  onClose,
  onAdd,
  addLabel,
  panelMount = "selected",
  className,
}: TabsProps<T>) {
  const strings = useStrings();
  const [inner, setInner] = useState<T | undefined>(defaultValue ?? items[0]?.value);
  const selected = value ?? inner;
  const [visited, setVisited] = useState<ReadonlySet<T>>(() => new Set(selected === undefined ? [] : [selected]));
  if (selected !== undefined && panelMount === "visited" && !visited.has(selected)) {
    setVisited(new Set([...visited, selected]));
  }

  const listRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState({ back: false, forward: false });
  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // scrollLeft is negative in right-to-left layouts
    const at = Math.abs(el.scrollLeft);
    const next = { back: at > 1, forward: at < max - 1 };
    setOverflow((o) => (o.back === next.back && o.forward === next.forward ? o : next));
  }, []);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro?.disconnect();
    };
  }, [measure, items.length]);
  // keep the selected tab in view
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>("[data-active]")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [selected]);
  const scrollBy = (dir: -1 | 1) => {
    const el = listRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: dir * rtl * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const scrollButton = (dir: -1 | 1) => (
    // Pointer only: the arrow keys already move along the list, so screen readers and the tab order skip it.
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={() => scrollBy(dir)}
      className={cn(
        "absolute inset-y-0 z-10 grid w-8 cursor-pointer place-items-center bg-paper text-ink-soft hover:text-ink [&_svg]:size-icon-sm",
        dir < 0 ? "start-0" : "end-0",
      )}
    >
      {dir < 0 ? <ChevronLeftIcon className="rtl:rotate-180" /> : <ChevronRightIcon className="rtl:rotate-180" />}
    </button>
  );

  const mounted = (item: TabItem<T>) =>
    panelMount === "all" || item.value === selected || (panelMount === "visited" && visited.has(item.value));

  return (
    <BaseTabs.Root
      value={selected}
      onValueChange={(v) => {
        if (value === undefined) setInner(v as T);
        onValueChange?.(v as T);
      }}
      className={cn("flex min-w-0 flex-col", className)}
    >
      <div className="flex min-w-0 items-end gap-1">
        <div className="relative flex min-w-0 flex-1">
          {overflow.back && scrollButton(-1)}
          <BaseTabs.List
            ref={listRef}
            aria-label={label}
            className={cn("flex max-w-full min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]", listVariants[variant])}
          >
            {items.map((item) => {
              const closable = !!item.closable && onClose !== undefined;
              const tab = (
                <BaseTabs.Tab
                  key={item.value}
                  value={item.value}
                  disabled={item.disabled}
                  aria-keyshortcuts={closable ? "Delete" : undefined}
                  onKeyDown={
                    closable
                      ? (e) => {
                          if (e.key === "Delete" || e.key === "Backspace") {
                            e.preventDefault();
                            onClose(item.value);
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center justify-center text-label whitespace-nowrap select-none",
                    transitionColors,
                    focusRingInset,
                    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
                    tabVariants[variant],
                    closable && closablePad[variant],
                  )}
                >
                  {item.label}
                </BaseTabs.Tab>
              );
              if (!closable) return tab;
              return (
                <div key={item.value} role="presentation" className="relative flex shrink-0 items-center">
                  {tab}
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={formatString(strings.closeTab, { label: text(item.label, item.value) })}
                    onClick={() => onClose(item.value)}
                    className={cn(
                      "absolute end-2 grid size-6 cursor-pointer place-items-center rounded-sm text-ink-faint hover:bg-paper-shade hover:text-ink [&_svg]:size-icon-sm",
                      hitPad,
                      transitionColors,
                    )}
                  >
                    <CloseIcon aria-hidden />
                  </button>
                </div>
              );
            })}
          </BaseTabs.List>
          {overflow.forward && scrollButton(1)}
        </div>
        {onAdd && (
          <IconButton
            size="sm"
            icon={<PlusIcon />}
            label={addLabel ?? strings.addTab}
            onClick={onAdd}
            className={variant === "pill" ? undefined : "mb-1"}
          />
        )}
      </div>
      {items.map(
        (item) =>
          item.content !== undefined &&
          mounted(item) && (
            <BaseTabs.Panel
              key={item.value}
              value={item.value}
              keepMounted={panelMount !== "selected"}
              className={cn(
                variant === "card" ? "rounded-b-md border border-t-0 border-rule bg-paper-card p-4" : "pt-4",
                focusRing,
              )}
            >
              {item.content}
            </BaseTabs.Panel>
          ),
      )}
    </BaseTabs.Root>
  );
}
