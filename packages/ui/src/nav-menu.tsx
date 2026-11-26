"use client";

import { Menu } from "@base-ui/react/menu";
import { tokens } from "@thichhoc-org/tokens";
import { useId, useState, type ReactNode } from "react";

import { focusRing, focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { MenuEntries, menuPopupClass, type DropdownMenuItem } from "./dropdown-menu.js";
import { ChevronDownIcon } from "./icons.js";
import { badgeLabel, NavBadge, type NavBadgeProps } from "./nav-badge.js";
import { NavLink, type NavTarget } from "./nav-link.js";
import { useStrings } from "./theme-provider.js";

/** One destination, or with `children` a sub-menu (the item is then a toggle, not a link). */
export interface NavMenuItem extends NavTarget, NavBadgeProps {
  /** Short: the visible text and the accessible name. */
  label: string;
  /** A lucide icon; sized by the menu. Needed for a useful collapsed rail. */
  icon?: ReactNode;
  /** A sub-menu, one level deep. */
  children?: readonly NavMenuItem[];
  /** Vertical: the sub-menu starts open. It also starts open when a child is `current`. */
  defaultOpen?: boolean;
}

export type NavMenuOrientation = "vertical" | "horizontal";

export interface NavMenuProps {
  items: readonly NavMenuItem[];
  orientation?: NavMenuOrientation;
  /** Vertical only: icons only, labels kept for screen readers; sub-menus open as popups. */
  collapsed?: boolean;
  /** With a label the menu renders its own `<nav aria-label>`; without, put it inside a landmark. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const hasCurrent = (item: NavMenuItem) => item.children?.some((c) => c.current) ?? false;

/** The look of a vertical item — also AppShell's side nav. */
function verticalItemClass(current: boolean, collapsed: boolean, active = false) {
  return cn(
    "flex h-control-md min-w-0 cursor-pointer items-center gap-3 rounded-md text-label no-underline",
    "[&_svg]:size-icon [&_svg]:shrink-0",
    collapsed ? "w-hit justify-center" : "w-full px-3",
    transitionColors,
    focusRing,
    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
    current
      ? "bg-accent-soft text-accent"
      : active
        ? "text-accent hover:bg-paper-shade"
        : "text-ink-soft hover:bg-paper-shade hover:text-ink data-popup-open:bg-paper-shade",
  );
}

function horizontalItemClass(current: boolean) {
  return cn(
    "relative flex h-control-md shrink-0 cursor-pointer items-center gap-2 px-3 text-label whitespace-nowrap no-underline",
    "[&_svg]:size-icon [&_svg]:shrink-0",
    // the current bar, 2 high, like an underline tab
    "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-pill",
    transitionColors,
    focusRingInset,
    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
    current ? "text-accent after:bg-accent" : "text-ink-soft hover:text-ink data-popup-open:text-ink",
  );
}

function Icon({ item, collapsed }: { item: NavMenuItem; collapsed: boolean }) {
  if (!item.icon) return null;
  return (
    <span aria-hidden className="relative inline-flex">
      {item.icon}
      {collapsed && <NavBadge badge={item.badge} dot={item.dot} className="absolute -top-1.5 -end-2" />}
    </span>
  );
}

function Body({ item, collapsed }: { item: NavMenuItem; collapsed: boolean }) {
  const strings = useStrings();
  const news = badgeLabel(strings, item);
  return (
    <>
      <Icon item={item} collapsed={collapsed} />
      <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
      {!collapsed && <NavBadge badge={item.badge} dot={item.dot} className="ms-auto" />}
      {news && <span className="sr-only">, {news}</span>}
    </>
  );
}

const toEntries = (children: readonly NavMenuItem[]): DropdownMenuItem[] =>
  children.map((c) => ({
    label: c.label,
    icon: c.icon,
    href: c.href,
    render: c.render,
    onClick: c.onClick,
    disabled: c.disabled,
    current: c.current,
  }));

/** A parent whose children open as a popup (horizontal, collapsed rail). */
function PopupParent({
  item,
  className,
  collapsed,
  side,
}: {
  item: NavMenuItem;
  className: string;
  collapsed: boolean;
  side: "bottom" | "inline-end";
}) {
  return (
    <Menu.Root>
      <Menu.Trigger disabled={item.disabled} className={className}>
        <Body item={item} collapsed={collapsed} />
        {!collapsed && (
          <ChevronDownIcon
            aria-hidden
            className="ms-auto text-ink-faint transition-transform duration-(--duration-fast) ease-standard in-data-popup-open:rotate-180"
          />
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side={side} align="start" sideOffset={tokens.space.unit} className="z-50 outline-none">
          <Menu.Popup aria-label={item.label} className={menuPopupClass}>
            <MenuEntries items={toEntries(item.children ?? [])} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** A vertical parent that opens its children inline. */
function InlineParent({ item }: { item: NavMenuItem }) {
  const [open, setOpen] = useState(item.defaultOpen ?? hasCurrent(item));
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        disabled={item.disabled}
        data-disabled={item.disabled ? "" : undefined}
        onClick={() => setOpen(!open)}
        className={verticalItemClass(false, false, hasCurrent(item))}
      >
        <Body item={item} collapsed={false} />
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "ms-auto text-ink-faint transition-transform duration-(--duration-fast) ease-standard",
            open && "rotate-180",
          )}
        />
      </button>
      <ul id={id} hidden={!open} className="mt-1 flex flex-col gap-1">
        {item.children?.map((child, i) => (
          <li key={i}>
            <NavLink item={child} className={cn(verticalItemClass(!!child.current, false), !child.icon && "ps-11")}>
              <Body item={child} collapsed={false} />
            </NavLink>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * A list of destinations: vertical in a side panel (inline sub-menus), horizontal in a header, or a collapsed icon
 * rail (sub-menus as popups). Spec: docs/components/nav-menu.md.
 */
export function NavMenu({ items, orientation = "vertical", collapsed = false, label, className }: NavMenuProps) {
  const horizontal = orientation === "horizontal";
  const rail = !horizontal && collapsed;
  const list = (
    <ul
      className={cn(
        horizontal ? "flex max-w-full min-w-0 gap-1 overflow-x-auto" : "flex flex-col gap-1",
        !label && className,
      )}
    >
      {items.map((item, i) => {
        const current = !!item.current || hasCurrent(item);
        const parent = item.children !== undefined && item.children.length > 0;
        const cls = horizontal ? horizontalItemClass(current) : verticalItemClass(current, rail);
        return (
          <li key={i} className={horizontal ? "flex shrink-0" : undefined}>
            {parent && (horizontal || rail) ? (
              <PopupParent item={item} className={cls} collapsed={rail} side={horizontal ? "bottom" : "inline-end"} />
            ) : parent ? (
              <InlineParent item={item} />
            ) : (
              <NavLink item={item} className={cls}>
                <Body item={item} collapsed={rail} />
              </NavLink>
            )}
          </li>
        );
      })}
    </ul>
  );
  if (!label) return list;
  return (
    <nav aria-label={label} className={cn("min-w-0", className)}>
      {list}
    </nav>
  );
}
