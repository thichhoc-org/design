/*
 * Layout class strings shared by the layout components (Stack, Cluster,
 * Space, Grid, Masonry, AppShell, PageHeader), so a gap or a page edge means
 * the same thing everywhere. Spec: docs/components/stack.md, app-shell.md.
 */
import { cn } from "./cn.js";

/**
 * The gap scale of every layout component, from the space scale (unit = 4): `xs` 8 · `sm` 12 · `md` 16 · `lg` 24 ·
 * `xl` 40 — the same steps as `.th-stack--*` in @thichhoc-org/css and `ThGap` in Flutter.
 */
export type Gap = "none" | "xs" | "sm" | "md" | "lg" | "xl";

/** `gap-*` for each step. */
export const gapClass: Record<Gap, string> = {
  none: "gap-0",
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-10",
};

/**
 * The one page gutter: `gutter` (16) on phones, `gutter-wide` (24) from `sm`. The shell header, the content frame
 * and the footer all use it, so every page's content edge lines up with the header logo.
 */
export const pageGutter = "px-gutter sm:px-gutter-wide";

/**
 * Content widths: `page` matches the header and footer (hubs, lists, dashboards), `reader` is the measure for one
 * long run of text, `app` a phone-first screen on a wide display. `reader` and `app` centre a narrower column; a
 * page-width page that wants a text measure puts `max-w-reader` on an inner, left-aligned column instead.
 */
export type FrameWidth = "page" | "reader" | "app";

const frameWidths: Record<FrameWidth, string> = {
  page: "max-w-page",
  reader: "max-w-reader",
  app: "max-w-app",
};

/** Class string of the page frame: centred, capped at `width`, padded by the page gutter. */
export function frameClass(width: FrameWidth = "page"): string {
  return cn("mx-auto w-full min-w-0", frameWidths[width], pageGutter);
}
