"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { ArrowUpIcon, CloseIcon } from "./icons.js";
import { NavLink } from "./nav-link.js";
import { focusWithoutScroll, scrollBehavior } from "./scroll.js";
import { useStrings, useTheme } from "./theme-provider.js";

export type FloatButtonVariant = "primary" | "secondary";

export interface FloatButtonProps {
  /** A lucide icon; sized `icon-lg`. */
  icon: ReactNode;
  /** Required: the accessible name, and the visible text when `extended`. */
  label: string;
  variant?: FloatButtonVariant;
  /** Shows `label` beside the icon, in a pill. */
  extended?: boolean;
  href?: string;
  /** Replace the link element, e.g. `render={<Link href="/moi" />}`. */
  render?: ReactElement;
  onClick?: () => void;
  /** Layout only. */
  className?: string;
}

/** Inside a FloatButtonGroup a FloatButton is not placed by itself. */
const InGroup = createContext(false);

/**
 * The corner: one page gutter in from the end and the bottom, above the safe-area inset and above a fixed bottom bar
 * (`--th-bottom-bar`, set below `lg` while a BottomNav — AppShell's included — is on the page; styles.css).
 */
const corner =
  "fixed end-gutter bottom-[calc(var(--th-bottom-bar,0rem)+env(safe-area-inset-bottom)+var(--space-gutter))] z-30 sm:end-gutter-wide";

const variants: Record<FloatButtonVariant, string> = {
  primary: "border-transparent bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "border-rule bg-paper-card text-ink hover:bg-paper-shade",
};

/** Appears with a fade and a 90 % scale. */
const appear = "transition-[opacity,scale,background-color,color] duration-(--duration-fast) ease-standard starting:scale-90 starting:opacity-0";

function floatClass(variant: FloatButtonVariant, extended: boolean) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-pill border no-underline shadow-2 [&_svg]:size-icon-lg [&_svg]:shrink-0",
    extended ? "h-control-lg px-5 text-label" : "size-control-lg",
    transitionColors,
    appear,
    focusRing,
    variants[variant],
  );
}

/**
 * A round button floating at the bottom-end corner, for the one action a screen is about. Spec:
 * docs/components/float-button.md.
 */
export function FloatButton({
  icon,
  label,
  variant = "primary",
  extended = false,
  href,
  render,
  onClick,
  className,
}: FloatButtonProps) {
  const grouped = useContext(InGroup);
  return (
    <NavLink
      item={{ href, render, onClick }}
      className={cn(floatClass(variant, extended), !grouped && corner, className)}
      extra={extended ? undefined : { "aria-label": label }}
    >
      <span aria-hidden className="inline-flex">
        {icon}
      </span>
      {extended && <span className="truncate">{label}</span>}
    </NavLink>
  );
}

export interface FloatButtonGroupProps {
  /** FloatButtons and BackToTop, top to bottom. */
  children: ReactNode;
  /** With `label`: a trigger button that shows the others above it. */
  icon?: ReactNode;
  /** Name of the trigger. */
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  variant?: FloatButtonVariant;
  /** Layout only. */
  className?: string;
}

/** A stack of float buttons at the corner, optionally behind one trigger. Spec: docs/components/float-button.md. */
export function FloatButtonGroup({
  children,
  icon,
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  variant = "primary",
  className,
}: FloatButtonGroupProps) {
  const collapsible = icon !== undefined && label !== undefined;
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = !collapsible || (open ?? inner);
  const set = (v: boolean) => {
    if (open === undefined) setInner(v);
    onOpenChange?.(v);
  };
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div
      className={cn(corner, "flex flex-col items-end gap-3", className)}
      onKeyDown={(e) => {
        if (collapsible && isOpen && e.key === "Escape") {
          set(false);
          trigger.current?.focus();
        }
      }}
    >
      <InGroup.Provider value={true}>
        {isOpen && (
          <div id={id} className="flex flex-col items-end gap-3">
            {children}
          </div>
        )}
      </InGroup.Provider>
      {collapsible && (
        <button
          ref={trigger}
          type="button"
          aria-label={label}
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => set(!isOpen)}
          className={floatClass(variant, false)}
        >
          <span aria-hidden className="inline-flex">
            {isOpen ? <CloseIcon /> : icon}
          </span>
        </button>
      )}
    </div>
  );
}

export interface BackToTopProps {
  /** Default: strings `backToTop`. */
  label?: string;
  variant?: FloatButtonVariant;
  /** The element that scrolls, when it is not the window. */
  container?: () => HTMLElement | null;
  /** Layout only. */
  className?: string;
}

/**
 * Shows once the page has scrolled one viewport height; scrolls back to the top and puts focus on `<main>`. Spec:
 * docs/components/float-button.md.
 */
export function BackToTop({ label, variant = "secondary", container, className }: BackToTopProps) {
  const strings = useStrings();
  const { reducedMotion } = useTheme();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = container?.() ?? null;
    const scroller: HTMLElement | Window = el ?? window;
    const check = () => setShown(el ? el.scrollTop > el.clientHeight : window.scrollY > window.innerHeight);
    check();
    scroller.addEventListener("scroll", check, { passive: true });
    return () => scroller.removeEventListener("scroll", check);
  }, [container]);
  if (!shown) return null;
  return (
    <FloatButton
      icon={<ArrowUpIcon />}
      label={label ?? strings.backToTop}
      variant={variant}
      className={className}
      onClick={() => {
        const el = container?.() ?? null;
        (el ?? window).scrollTo({ top: 0, behavior: scrollBehavior(reducedMotion) });
        // the button leaves with the scroll: hand focus to the start of the content
        const main = (el ?? document).querySelector("main") ?? document.body;
        focusWithoutScroll(main);
      }}
    />
  );
}
