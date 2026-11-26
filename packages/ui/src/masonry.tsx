"use client";

import { Children, isValidElement, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";

import { cn } from "./cn.js";
import type { Gap } from "./frame.js";

interface MasonryOwnProps {
  /** The cards. Each child is kept whole: a card never breaks across two columns. */
  children: ReactNode;
  /**
   * The narrowest a column may get, in px. As many columns fit as this allows (one on a phone); default 240 (60
   * space units), like `.th-grid`.
   */
  minColumnWidth?: number;
  /** Never more columns than this, however wide the container. */
  maxColumns?: number;
  /** Space between columns and between cards. */
  gap?: Gap;
  /** Layout only. */
  className?: string;
}

export type MasonryProps = MasonryOwnProps & Omit<ComponentPropsWithRef<"div">, keyof MasonryOwnProps>;

// column-gap comes from `gap-*` (a multi-column container has no row gap); the card under it gets the same as a
// bottom margin, which the browser drops at the foot of each column.
const gaps: Record<Gap, [column: string, below: string]> = {
  none: ["gap-0", "mb-0"],
  xs: ["gap-2", "mb-2"],
  sm: ["gap-3", "mb-3"],
  md: ["gap-4", "mb-4"],
  lg: ["gap-6", "mb-6"],
  xl: ["gap-10", "mb-10"],
};

/**
 * A card wall: cards of different heights in balanced columns, flowing down the first column and on to the next (CSS
 * multi-column, no script). Reading and focus order are the children's order. Spec: docs/components/masonry.md.
 */
export function Masonry({ children, minColumnWidth, maxColumns, gap = "md", className, style, ...rest }: MasonryProps) {
  const [column, below] = gaps[gap];
  const columns: CSSProperties = {
    columnWidth: minColumnWidth === undefined ? "calc(var(--space-unit) * 60)" : `${minColumnWidth / 16}rem`,
    columnCount: maxColumns,
  };
  return (
    <div {...rest} style={{ ...columns, ...style }} className={cn("min-w-0", column, className)}>
      {Children.toArray(children).map((child, i) => (
        <div key={isValidElement(child) && child.key !== null ? child.key : i} className={cn("break-inside-avoid last:mb-0", below)}>
          {child}
        </div>
      ))}
    </div>
  );
}
