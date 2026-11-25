"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";

/** Columns of the grid. */
export const GRID_COLUMNS = 12;

/**
 * Space between columns and rows. `page` (default): the page gutter — `gutter` on phones, `gutter-wide` from `sm` —
 * so a gap is as wide as the page's own edge. `gutter`: always `gutter`. `none`: no gap.
 */
export type GridGutter = "page" | "gutter" | "none";

/** Breakpoints from tokens.json, mobile first. `base` is every width below `sm`. */
export type GridBreakpoint = "base" | "sm" | "md" | "lg" | "xl";

/** Columns (1–12) an item spans: one number for every width, or per breakpoint (each applies from its width up). */
export type GridSpan = number | Partial<Record<GridBreakpoint, number>>;

interface GridOwnProps {
  children?: ReactNode;
  gutter?: GridGutter;
  /** Replace the rendered element, e.g. `render={<ul />}`. */
  render?: ReactElement;
  /** Layout only. */
  className?: string;
}

export type GridProps = GridOwnProps & Omit<ComponentPropsWithRef<"div">, keyof GridOwnProps>;

interface GridItemOwnProps {
  children?: ReactNode;
  /** Default 12: full width on phones. Typical: `{ base: 12, md: 6, lg: 4 }`. */
  span?: GridSpan;
  /** Replace the rendered element, e.g. `render={<li />}`. */
  render?: ReactElement;
  /** Layout only. */
  className?: string;
}

export type GridItemProps = GridItemOwnProps & Omit<ComponentPropsWithRef<"div">, keyof GridItemOwnProps>;

const gutters: Record<GridGutter, string> = {
  page: "gap-gutter sm:gap-gutter-wide",
  gutter: "gap-gutter",
  none: "gap-0",
};

const BREAKPOINTS: readonly GridBreakpoint[] = ["base", "sm", "md", "lg", "xl"];

const clampSpan = (n: number) => Math.min(GRID_COLUMNS, Math.max(1, Math.round(n)));

/**
 * The span at every breakpoint, each inheriting the one below it when not given — so every breakpoint's variable is
 * set and a media query never meets an undefined one.
 */
export function resolveSpan(span: GridSpan = GRID_COLUMNS): Record<GridBreakpoint, number> {
  const given = typeof span === "number" ? { base: span } : span;
  let last = GRID_COLUMNS;
  const out = {} as Record<GridBreakpoint, number>;
  for (const bp of BREAKPOINTS) {
    last = given[bp] === undefined ? last : clampSpan(given[bp]);
    out[bp] = last;
  }
  return out;
}

/** A 12-column grid; breakpoints come from the tokens. Spec: docs/components/grid.md. */
export function Grid({ children, gutter = "page", render, className, ...rest }: GridProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(
      { className: cn("grid min-w-0 grid-cols-12", gutters[gutter], className), children },
      rest,
    ),
  });
}

/** One cell of a Grid. Spec: docs/components/grid.md. */
export function GridItem({ children, span, render, className, style, ...rest }: GridItemProps) {
  const s = resolveSpan(span);
  const vars = {
    "--th-span": s.base,
    "--th-span-sm": s.sm,
    "--th-span-md": s.md,
    "--th-span-lg": s.lg,
    "--th-span-xl": s.xl,
  } as CSSProperties;
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(
      {
        className: cn(
          "min-w-0",
          "col-span-(--th-span) sm:col-span-(--th-span-sm) md:col-span-(--th-span-md) lg:col-span-(--th-span-lg) xl:col-span-(--th-span-xl)",
          className,
        ),
        style: { ...vars, ...style },
        children,
      },
      rest,
    ),
  });
}
