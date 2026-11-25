"use client";

import { useId, useState, type ReactElement, type ReactNode } from "react";

import { BottomNav } from "./bottom-nav.js";
import { focusRing } from "./classes.js";
import { cn } from "./cn.js";
import { frameClass, pageGutter, type FrameWidth } from "./frame.js";
import { IconButton } from "./icon-button.js";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "./icons.js";
import type { NavBadgeProps } from "./nav-badge.js";
import { NavMenu } from "./nav-menu.js";

/** One destination of the app's navigation: the side nav from `lg`, the bottom bar below it. */
export interface AppShellNavItem extends NavBadgeProps {
  /** Short, one or two words: it is also the bottom bar's caption. */
  label: string;
  /** A lucide icon; sized by the shell. */
  icon: ReactNode;
  href?: string;
  /** Replace the link element, e.g. `render={<Link href="/lop" />}` for next/link. */
  render?: ReactElement;
  /** For a destination that is not a URL (a tab of a single-page app). */
  onClick?: () => void;
  /** The page being shown: `aria-current="page"` and the selected look. */
  current?: boolean;
}

export interface AppShellProps {
  /** The page. Framed: centred, capped at `width`, padded by the page gutter. */
  children: ReactNode;
  /** Start of the header: the logo or wordmark. Its left edge is the page gutter, the same as the content's. */
  brand?: ReactNode;
  /** End of the header: a few links, an avatar, a primary action. */
  actions?: ReactNode;
  /** The app's main destinations (3–5 for the bottom bar). Omit for a site with header links only. */
  nav?: readonly AppShellNavItem[];
  /** Accessible name of the navigation. */
  navLabel?: string;
  /** The side nav shows icons only (controlled). */
  navCollapsed?: boolean;
  defaultNavCollapsed?: boolean;
  onNavCollapsedChange?: (collapsed: boolean) => void;
  /** Width of the content frame. */
  width?: FrameWidth;
  /** Under the content, in a page-width frame on the shaded surface. */
  footer?: ReactNode;
  /** Text of the skip link, the first thing a keyboard reaches. */
  skipLabel?: string;
  /** Names of the side-nav toggle, [collapse, expand]. */
  toggleLabels?: readonly [collapse: string, expand: string];
  /** Layout only. */
  className?: string;
}

/**
 * The frame of an app or site: header, collapsible side nav (from `lg`), content, footer, and on phones a bottom
 * navigation bar. Spec: docs/components/app-shell.md.
 */
export function AppShell({
  children,
  brand,
  actions,
  nav,
  navLabel = "Điều hướng chính",
  navCollapsed,
  defaultNavCollapsed = false,
  onNavCollapsedChange,
  width = "page",
  footer,
  skipLabel = "Bỏ qua đến nội dung",
  toggleLabels = ["Thu gọn thanh bên", "Mở rộng thanh bên"],
  className,
}: AppShellProps) {
  const [innerCollapsed, setInnerCollapsed] = useState(defaultNavCollapsed);
  const collapsed = navCollapsed ?? innerCollapsed;
  const setCollapsed = (v: boolean) => {
    if (navCollapsed === undefined) setInnerCollapsed(v);
    onNavCollapsedChange?.(v);
  };
  const mainId = useId();
  const sideId = useId();
  const hasNav = nav !== undefined && nav.length > 0;

  return (
    <div
      className={cn(
        "flex min-h-dvh min-w-0 flex-col bg-paper text-ink-soft",
        // FloatButton clears the bottom bar by this much
        hasNav && "max-lg:[--th-float-offset:var(--bottom-nav-height)]",
        className,
      )}
    >
      <a
        href={`#${mainId}`}
        className={cn(
          "sr-only z-50 rounded-md bg-paper-card text-label text-accent shadow-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-3",
          focusRing,
        )}
      >
        {skipLabel}
      </a>

      <header className="sticky top-0 z-40 border-b border-rule bg-paper">
        {/* With a side nav the header spans the window; without, it is the page frame — either way its start edge
            is the page gutter, the content's edge. */}
        <div
          className={cn(
            hasNav ? cn("w-full", pageGutter) : frameClass("page"),
            "flex h-header-height items-center justify-between gap-4",
          )}
        >
          <div className="flex min-w-0 items-center">{brand}</div>
          {actions && <div className="flex min-w-0 shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>

      <div className="flex min-w-0 flex-1">
        {hasNav && (
          <nav
            id={sideId}
            aria-label={navLabel}
            className={cn(
              // nav padding 3 + item padding 3 = gutter-wide: the icons line up with the logo above
              "sticky top-header-height hidden h-[calc(100dvh-var(--header-height))] shrink-0 flex-col gap-1 overflow-y-auto border-e border-rule px-3 py-4 lg:flex",
              "transition-[width] duration-(--duration-base) ease-standard",
              collapsed ? "w-[calc(var(--hit)+var(--spacing)*6)]" : "w-nav",
            )}
          >
            <NavMenu items={nav} collapsed={collapsed} />
            <IconButton
              className="mt-auto"
              icon={collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
              label={collapsed ? toggleLabels[1] : toggleLabels[0]}
              aria-expanded={!collapsed}
              aria-controls={sideId}
              onClick={() => setCollapsed(!collapsed)}
            />
          </nav>
        )}

        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            // room for the fixed bottom bar and the home indicator under it
            hasNav && "max-lg:pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))]",
          )}
        >
          <main id={mainId} tabIndex={-1} className={cn(frameClass(width), "flex-1 py-8 outline-none")}>
            {children}
          </main>
          {footer && (
            <footer className="border-t border-rule bg-paper-shade">
              <div className={cn(frameClass("page"), "py-8")}>{footer}</div>
            </footer>
          )}
        </div>
      </div>

      {hasNav && <BottomNav items={nav} label={navLabel} className="lg:hidden" />}
    </div>
  );
}
