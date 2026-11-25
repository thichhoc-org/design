"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import type { ReactNode } from "react";

import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { ChevronDownIcon } from "./icons.js";

export interface AccordionItem {
  value: string;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

/** `bordered`: a card-like box. `borderless`: only lines between sections (nested accordions, page sections). */
export type AccordionVariant = "bordered" | "borderless";

export interface AccordionProps {
  items: readonly AccordionItem[];
  /** Several sections open at once. */
  multiple?: boolean;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  variant?: AccordionVariant;
  /** Each trigger sits in a heading of this level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Layout only. */
  className?: string;
}

/** Sections that open under their headings (Ant's Collapse). Base UI Accordion. Spec: docs/components/accordion.md. */
export function Accordion({
  items,
  multiple = false,
  value,
  defaultValue,
  onValueChange,
  variant = "bordered",
  headingLevel = 3,
  className,
}: AccordionProps) {
  const bordered = variant === "bordered";
  const Heading = `h${headingLevel}` as const;
  return (
    <BaseAccordion.Root
      multiple={multiple}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => onValueChange?.(v as string[])}
      className={cn(
        "flex min-w-0 flex-col divide-y divide-rule",
        bordered ? "overflow-hidden rounded-lg border border-rule bg-paper-card" : "border-b border-rule",
        className,
      )}
    >
      {items.map((item) => (
        <BaseAccordion.Item key={item.value} value={item.value} disabled={item.disabled}>
          <BaseAccordion.Header render={<Heading />} className="m-0">
            <BaseAccordion.Trigger
              className={cn(
                "group flex min-h-row w-full cursor-pointer items-center gap-3 py-3 text-left text-body font-semibold text-ink",
                bordered ? "px-inset" : "px-0",
                "hover:bg-paper-shade data-disabled:cursor-not-allowed data-disabled:opacity-45 data-disabled:hover:bg-transparent",
                transitionColors,
                focusRingInset,
              )}
            >
              <span className="min-w-0 flex-1">{item.title}</span>
              <ChevronDownIcon
                aria-hidden
                className="size-icon shrink-0 text-ink-faint transition-transform duration-(--duration-base) ease-standard group-data-panel-open:rotate-180"
              />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            className={cn(
              "h-(--accordion-panel-height) overflow-hidden text-body text-ink-soft",
              "transition-[height] duration-(--duration-base) ease-standard data-ending-style:h-0 data-starting-style:h-0",
            )}
          >
            <div className={cn("pb-4", bordered ? "px-inset" : "px-0")}>{item.content}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
