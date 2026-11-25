"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "./cn.js";

/* ============================================================
   VisuallyHidden
   ============================================================ */

export interface VisuallyHiddenProps extends ComponentPropsWithRef<"span"> {
  /** Show it again while it (or something inside) has keyboard focus: a "skip to content" link. */
  focusable?: boolean;
}

/** Text for screen readers only (Tailwind `sr-only`, @thichhoc-org/css `th-sr-only`). Spec: docs/components/utilities.md. */
export function VisuallyHidden({ focusable = false, className, ...rest }: VisuallyHiddenProps) {
  return <span {...rest} className={cn("sr-only", focusable && "focus-within:not-sr-only focus:not-sr-only", className)} />;
}

/* ============================================================
   ClientOnly
   ============================================================ */

const noop = () => () => {};

/** True after hydration, false on the server and during hydration (no mismatch, no effect flash on later renders). */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export interface ClientOnlyProps {
  children: ReactNode;
  /** Rendered on the server and during hydration, e.g. a Skeleton of the same size. */
  fallback?: ReactNode;
}

/**
 * Renders `children` only in the browser: for code that reads `window`, the clipboard, the user's time zone. The
 * server and the hydration pass render `fallback`. Spec: docs/components/utilities.md.
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
  return useIsClient() ? children : fallback;
}

/* ============================================================
   Portal
   ============================================================ */

export interface PortalProps {
  children: ReactNode;
  /** Where to mount. Default `document.body`. */
  container?: Element | null;
}

/**
 * Renders `children` at the end of `<body>` (or `container`), outside any `overflow: hidden` or stacking context of
 * its parent. Nothing on the server. Dialog, Sheet, Toast and Select already portal; this is for an app's own floating
 * UI. Spec: docs/components/utilities.md.
 */
export function Portal({ children, container }: PortalProps) {
  const client = useIsClient();
  if (!client) return null;
  return createPortal(children, container ?? document.body);
}

/* ============================================================
   FocusTrap
   ============================================================ */

const TABBABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable=false])",
  "[tabindex]",
].join(",");

function tabbables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.closest("[inert]") && !el.hidden && el.getAttribute("aria-hidden") !== "true",
  );
}

export interface FocusTrapProps extends Omit<ComponentPropsWithRef<"div">, "ref"> {
  children: ReactNode;
  /** Trap while true (default). Turning it off returns focus. */
  active?: boolean;
  /** Focused on activation. Default: the first tabbable element, else the trap itself. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Give focus back to the element that had it before activation (default true). */
  returnFocus?: boolean;
}

/**
 * Keeps Tab and Shift+Tab inside its children while `active`, and gives focus back afterwards. Dialog and Sheet already
 * trap focus; use this for an app's own modal surface (a full-screen exam timer, an inline editor). Spec:
 * docs/components/utilities.md.
 */
export function FocusTrap({ children, active = true, initialFocus, returnFocus = true, onKeyDown, ...rest }: FocusTrapProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;
    const before = document.activeElement as HTMLElement | null;
    if (!root.contains(document.activeElement)) {
      (initialFocus?.current ?? tabbables(root)[0] ?? root).focus();
    }
    // Focus that escapes anyway (a click outside, a script) is pulled back in.
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof Node && !root.contains(e.target)) (tabbables(root)[0] ?? root).focus();
    };
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      if (returnFocus && before && document.contains(before)) before.focus();
    };
  }, [active, initialFocus, returnFocus]);

  return (
    <div
      {...rest}
      ref={ref}
      tabIndex={-1}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        const root = ref.current;
        if (!active || e.key !== "Tab" || !root || e.defaultPrevented) return;
        const items = tabbables(root);
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) {
          e.preventDefault();
          return;
        }
        if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      className={cn("outline-none", rest.className)}
    >
      {children}
    </div>
  );
}
