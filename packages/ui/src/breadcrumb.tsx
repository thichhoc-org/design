"use client";

import type { ReactNode } from "react";

import { focusRing, hitPadY, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { DropdownMenu } from "./dropdown-menu.js";
import { IconButton } from "./icon-button.js";
import { ChevronRightIcon, EllipsisIcon } from "./icons.js";
import { NavLink, type NavTarget } from "./nav-link.js";
import { useStrings } from "./theme-provider.js";

/** One page of the trail. The last item is the current page and is not a link. */
export interface BreadcrumbItem extends Pick<NavTarget, "href" | "render" | "onClick"> {
  label: string;
}

/** `auto`: collapse below `sm` · `always` · `never`. */
export type BreadcrumbCollapse = "auto" | "always" | "never";

export interface BreadcrumbProps {
  /** Top first; the last one is the current page. */
  items: readonly BreadcrumbItem[];
  /** Collapsed: a "⋯" menu holds every page but the last two. */
  collapse?: BreadcrumbCollapse;
  /** Between items; hidden from screen readers. Default: a chevron. */
  separator?: ReactNode;
  /** Name of the `<nav>`. Default: strings `breadcrumb`. */
  label?: string;
  /** Name of the "⋯" button. Default: strings `showPath`. */
  moreLabel?: string;
  /** Layout only. */
  className?: string;
}

/**
 * Where this page sits: the pages above it, each a link, ending at the current page. On phones the earlier pages fold
 * into a "⋯" menu. Spec: docs/components/breadcrumb.md.
 */
export function Breadcrumb({ items, collapse = "auto", separator, label, moreLabel, className }: BreadcrumbProps) {
  const strings = useStrings();
  const canCollapse = collapse !== "never" && items.length > 2;
  const hidden = canCollapse ? items.slice(0, -2) : [];
  // `auto` renders both trails and lets CSS pick, so it works on the server
  const hideClass = collapse === "always" ? "hidden" : "max-sm:hidden";
  const sep = (
    <span aria-hidden className="inline-flex shrink-0 text-ink-faint [&_svg]:size-icon-sm">
      {separator ?? <ChevronRightIcon />}
    </span>
  );
  return (
    <nav aria-label={label ?? strings.breadcrumb} className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-small">
        {canCollapse && (
          <li className={cn("flex items-center", collapse === "auto" && "sm:hidden")}>
            <DropdownMenu
              items={hidden.map((item) => ({ label: item.label, href: item.href, render: item.render, onClick: item.onClick }))}
            >
              <IconButton size="sm" icon={<EllipsisIcon />} label={moreLabel ?? strings.showPath} className="-ms-2" />
            </DropdownMenu>
          </li>
        )}
        {items.map((item, i) => {
          const last = i === items.length - 1;
          const folded = canCollapse && i < items.length - 2;
          return (
            <li key={i} className={cn("flex min-w-0 items-center gap-1.5", folded && hideClass)}>
              {i > 0 && sep}
              {last ? (
                <span aria-current="page" className="block max-w-64 truncate text-ink">
                  {item.label}
                </span>
              ) : (
                <NavLink
                  item={item}
                  className={cn(
                    "relative min-w-0 cursor-pointer rounded-sm text-ink-soft underline-offset-2 hover:text-ink hover:underline",
                    hitPadY,
                    transitionColors,
                    focusRing,
                  )}
                >
                  <span className="block max-w-64 truncate">{item.label}</span>
                </NavLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
