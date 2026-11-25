"use client";

import type { ReactNode } from "react";

import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { badgeLabel, NavBadge, type NavBadgeProps } from "./nav-badge.js";
import { NavLink, type NavTarget } from "./nav-link.js";
import { useStrings } from "./theme-provider.js";

/** One destination of the bottom bar. */
export interface BottomNavItem extends NavTarget, NavBadgeProps {
  /** Short, one or two words: the caption under the icon. */
  label: string;
  /** A lucide icon; sized by the bar. */
  icon: ReactNode;
}

export interface BottomNavProps {
  /** 3–5 destinations. */
  items: readonly BottomNavItem[];
  /** Name of the `<nav>`. Default: strings `mainNavigation`. */
  label?: string;
  /** Fixed to the bottom of the viewport (default). `false`: in the flow, e.g. inside a preview frame. */
  fixed?: boolean;
  /** Layout only, e.g. `lg:hidden`. */
  className?: string;
}

/**
 * The phone app's main destinations along the bottom of the screen: icons with captions, a badge for news. Pads the
 * home-indicator inset itself. Spec: docs/components/bottom-nav.md.
 */
export function BottomNav({ items, label, fixed = true, className }: BottomNavProps) {
  const strings = useStrings();
  return (
    <nav
      aria-label={label ?? strings.mainNavigation}
      // floating overlays (toasts, FloatButton) clear a fixed bar through --th-bottom-bar (styles.css)
      data-th-bottom-bar={fixed ? "" : undefined}
      className={cn(
        "border-t border-rule bg-paper-card pb-[env(safe-area-inset-bottom)]",
        fixed && "fixed inset-x-0 bottom-0 z-40",
        className,
      )}
    >
      <ul className="flex h-bottom-nav-height">
        {items.map((item, i) => {
          const news = badgeLabel(strings, item);
          return (
            <li key={i} className="flex min-w-0 flex-1">
              <NavLink
                item={item}
                className={cn(
                  "group flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-caption no-underline",
                  // inside the item: the bar's edge and its neighbours would clip an outer ring
                  focusRingInset,
                  "data-disabled:cursor-not-allowed data-disabled:opacity-45",
                  item.current ? "text-accent" : "text-ink-soft hover:text-ink",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "relative inline-grid h-7 w-14 place-items-center rounded-pill [&_svg]:size-icon",
                    transitionColors,
                    item.current ? "bg-accent-soft" : "group-hover:bg-paper-shade",
                  )}
                >
                  {item.icon}
                  <NavBadge badge={item.badge} dot={item.dot} className="absolute -top-1 end-2" />
                </span>
                <span className="max-w-full truncate px-1">{item.label}</span>
                {news && <span className="sr-only">, {news}</span>}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
