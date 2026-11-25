/*
 * The floating card shared by Popover, Popconfirm and Tour (#34): one surface, one entrance, so every anchored popup
 * looks and moves the same. Flutter keeps the same values in foundation/popup.dart.
 */
import { cn } from "./cn.js";

/** Sides a popup opens on; `start` / `end` follow the writing direction. Flips when there is no room. */
export type PopupSide = "top" | "bottom" | "start" | "end";

/** Base UI's side names for ours. */
export const baseSide = { top: "top", bottom: "bottom", start: "inline-start", end: "inline-end" } as const;

/** Gap between the trigger and the popup: 2 units (8). */
export const POPUP_OFFSET = 8;

/** Keeps a popup this far from the viewport edge: the gutter (16). */
export const POPUP_COLLISION_PADDING = 16;

/**
 * Hover delay before a tooltip, or a popover with `trigger="hover"`, opens: the contract's 500 ms
 * (Flutter `ThTooltip.defaultDelay`).
 */
export const TOOLTIP_DELAY = 500;

/** The card: paper-card, hairline rule, elev-2, radius lg, at most 80 units wide (the screen minus gutters). */
export const popupSurfaceClass = cn(
  "flex w-[min(calc(var(--space-unit)*80),calc(100vw-2*var(--space-gutter)))] flex-col gap-3 rounded-lg border border-rule bg-paper-card p-4 font-body text-ink shadow-2 outline-none",
  "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:ease-exit",
  "data-starting-style:scale-95 data-starting-style:opacity-0",
);
