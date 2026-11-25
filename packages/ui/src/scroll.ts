/*
 * Scrolling helpers shared by Anchor and BackToTop: smooth unless the user (OS setting or ThemeProvider) asked for
 * reduced motion.
 */
import type { ReducedMotion } from "./theme-provider.js";

/** `smooth`, or `auto` (instant) under reduced motion. */
export function scrollBehavior(setting: ReducedMotion): ScrollBehavior {
  if (setting === "reduce") return "auto";
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "auto";
  return "smooth";
}

/** Moves keyboard focus to `el` without scrolling, making it focusable first if it is not. */
export function focusWithoutScroll(el: HTMLElement) {
  if (!el.hasAttribute("tabindex") && el.tabIndex < 0) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}
