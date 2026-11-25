"use client";

/*
 * The element of a navigation destination: a link (`href`, or `render` for a router link) or, for a destination that
 * is not a URL, a button. Shared by AppShell, NavMenu, BottomNav and Breadcrumb.
 */
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ReactElement, ReactNode } from "react";

/** Where a destination goes: give `href`, `render` (e.g. `render={<Link href="/lop" />}`) or `onClick`. */
export interface NavTarget {
  href?: string;
  /** Replace the link element, e.g. `render={<Link href="/lop" />}` for next/link. */
  render?: ReactElement;
  /** For a destination that is not a URL (a tab of a single-page app). */
  onClick?: () => void;
  /** The page being shown: `aria-current="page"` and the selected look. */
  current?: boolean;
  disabled?: boolean;
}

export function NavLink({
  item,
  className,
  children,
  extra,
}: {
  item: NavTarget;
  className: string;
  children: ReactNode;
  /** More props for the element (aria-*, data-*). */
  extra?: Record<string, unknown>;
}) {
  const link = (item.href !== undefined || item.render !== undefined) && !item.disabled;
  return useRender({
    defaultTagName: link ? "a" : "button",
    render: item.disabled ? undefined : item.render,
    props: mergeProps<"a">(
      { className, children, onClick: item.disabled ? undefined : item.onClick },
      link ? {} : ({ type: "button", disabled: item.disabled } as object),
      item.href === undefined || item.disabled ? {} : { href: item.href },
      {
        ...(item.current ? { "aria-current": "page" } : {}),
        ...(item.disabled ? { "data-disabled": "" } : {}),
        ...extra,
      },
    ),
  });
}
