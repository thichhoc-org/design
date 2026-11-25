"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  /** The panel shown while this tab is selected. Omit to drive your own content from `onValueChange`. */
  content?: ReactNode;
  disabled?: boolean;
}

/** `underline`: a line under the selected tab, for page sections. `pill`: a filled pill, for compact switches. */
export type TabsVariant = "underline" | "pill";

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[];
  variant?: TabsVariant;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** Accessible name of the tab list. */
  label?: string;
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
};

/** Tabs switch between panels of one page. Arrow keys move, Enter / Space select. Spec: docs/components/tabs.md. */
export function Tabs<T extends string = string>({
  items,
  variant = "underline",
  value,
  defaultValue,
  onValueChange,
  label,
  className,
}: TabsProps<T>) {
  return (
    <BaseTabs.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={(v) => onValueChange?.(v as T)}
      className={cn("flex min-w-0 flex-col", className)}
    >
      <BaseTabs.List
        aria-label={label}
        className={cn(
          "flex max-w-full overflow-x-auto",
          variant === "underline" ? "border-b border-rule" : "gap-1",
        )}
      >
        {items.map((item) => (
          <BaseTabs.Tab
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={cn(
              "inline-flex shrink-0 cursor-pointer items-center justify-center text-label whitespace-nowrap select-none",
              transitionColors,
              focusRing,
              "focus-visible:-outline-offset-2",
              "data-disabled:cursor-not-allowed data-disabled:opacity-45",
              tabVariants[variant],
            )}
          >
            {item.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
      {items.map(
        (item) =>
          item.content !== undefined && (
            <BaseTabs.Panel key={item.value} value={item.value} className={cn("pt-4", focusRing)}>
              {item.content}
            </BaseTabs.Panel>
          ),
      )}
    </BaseTabs.Root>
  );
}
