import type { ReactNode } from "react";

import { cn } from "./cn.js";
import { columnsClass, columnsStyle, spanStyle } from "./columns.js";
import type { GridSpan } from "./grid.js";

export interface DescriptionItem {
  label: ReactNode;
  value: ReactNode;
  /** Columns this pair spans, capped at the current column count. */
  span?: number;
}

/** `vertical`: label above value. `horizontal`: label beside value. */
export type DescriptionLayout = "vertical" | "horizontal";

export interface DescriptionListProps {
  items: readonly DescriptionItem[];
  /** Columns per breakpoint (window width, as Grid). */
  columns?: GridSpan;
  layout?: DescriptionLayout;
  /** Lines around and between every cell. */
  bordered?: boolean;
  /** A heading above the list. */
  title?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Layout only. */
  className?: string;
}

const DEFAULT_COLUMNS: GridSpan = { base: 1, sm: 2, lg: 3 };

/** Read-only label/value pairs in a responsive grid (Ant's Descriptions). Spec: docs/components/description-list.md. */
export function DescriptionList({
  items,
  columns = DEFAULT_COLUMNS,
  layout = "vertical",
  bordered = false,
  title,
  headingLevel = 3,
  className,
}: DescriptionListProps) {
  const Heading = `h${headingLevel}` as const;
  const horizontal = layout === "horizontal";
  const list = (
    <dl
      style={columnsStyle(columns)}
      className={cn(columnsClass, "m-0 min-w-0", bordered ? "-me-px -mb-px gap-0" : "gap-x-6 gap-y-4")}
    >
      {items.map((item, i) => (
        <div
          key={i}
          style={spanStyle(item.span)}
          className={cn(
            "min-w-0",
            horizontal ? "grid grid-cols-[2fr_3fr]" : "flex flex-col gap-1",
            horizontal && !bordered && "gap-3",
            bordered && "border-e border-b border-rule",
            bordered && !horizontal && "px-4 py-3",
          )}
        >
          <dt className={cn("min-w-0 text-small text-ink-faint", bordered && horizontal && "bg-paper-shade px-4 py-3")}>
            {item.label}
          </dt>
          <dd className={cn("m-0 min-w-0 text-body break-words text-ink", bordered && horizontal && "border-s border-rule px-4 py-3")}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {title !== undefined && <Heading className="text-title text-ink">{title}</Heading>}
      {bordered ? <div className="overflow-hidden rounded-lg border border-rule bg-paper-card">{list}</div> : list}
    </div>
  );
}
