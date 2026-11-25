/*
 * Per-breakpoint column counts for the components that lay items out in a responsive grid (DescriptionList, List's
 * grid mode). Same breakpoints and span type as Grid, so `{ base: 1, sm: 2, lg: 3 }` means the same everywhere.
 */
import type { CSSProperties } from "react";

import { resolveSpan, type GridSpan } from "./grid.js";

/**
 * Sets `--th-c` to the column count in effect at each breakpoint; `columnsClass` turns it into the grid's columns.
 * An item spanning `n` uses `spanStyle(n)`, capped at the current count so it never adds an implicit column.
 */
export const columnsClass =
  "grid grid-cols-[repeat(var(--th-c),minmax(0,1fr))] [--th-c:var(--th-c-base)] sm:[--th-c:var(--th-c-sm)] md:[--th-c:var(--th-c-md)] lg:[--th-c:var(--th-c-lg)] xl:[--th-c:var(--th-c-xl)]";

/** The per-breakpoint variables `columnsClass` reads. */
export function columnsStyle(columns: GridSpan): CSSProperties {
  const c = resolveSpan(columns);
  return {
    "--th-c-base": c.base,
    "--th-c-sm": c.sm,
    "--th-c-md": c.md,
    "--th-c-lg": c.lg,
    "--th-c-xl": c.xl,
  } as CSSProperties;
}

/** Grid placement of an item spanning `span` columns (1 → nothing). */
export function spanStyle(span: number | undefined): CSSProperties | undefined {
  return span && span > 1 ? { gridColumn: `span min(${Math.round(span)}, var(--th-c))` } : undefined;
}
