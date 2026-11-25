"use client";

import { ContextMenu } from "@base-ui/react/context-menu";
import { Menu } from "@base-ui/react/menu";
import { tokens } from "@thichhoc-org/tokens";
import type { ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";
import { CheckIcon } from "./icons.js";

/** One command. Give `onClick`, or `href` / `render` for a link item. */
export interface DropdownMenuItem {
  type?: "item";
  label: string;
  /** A lucide icon before the label. */
  icon?: ReactNode;
  /** Keyboard shortcut shown at the end ("⌘D"). Display only. */
  shortcut?: string;
  /** Destructive: danger colours. */
  danger?: boolean;
  disabled?: boolean;
  /** A tick at the end when true; the item becomes a `menuitemcheckbox`. Leave undefined for a plain command. */
  checked?: boolean;
  onClick?: () => void;
  href?: string;
  /** Replace the link element, e.g. `render={<Link href="/lop" />}`. */
  render?: ReactElement;
  /** A link item for the page being shown (`aria-current="page"`), as in NavMenu's popups. */
  current?: boolean;
}

/** A caption heading over a few items. */
export interface DropdownMenuGroup {
  type: "group";
  label: string;
  items: readonly DropdownMenuItem[];
}

/** A hairline between sets of items. */
export interface DropdownMenuDivider {
  type: "divider";
}

export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuGroup | DropdownMenuDivider;

/** `click` (default), `hover` (also click and keyboard), `context` (right-click / long-press on the area). */
export type DropdownMenuOpenOn = "click" | "hover" | "context";

export type DropdownMenuSide = "bottom" | "top";
export type DropdownMenuAlign = "start" | "end";

export interface DropdownMenuProps {
  items: readonly DropdownMenuEntry[];
  /** The trigger: one element (a Button, an IconButton). With `openOn="context"`, the area that is right-clicked. */
  children: ReactElement;
  openOn?: DropdownMenuOpenOn;
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the menu. Defaults to the trigger's. */
  label?: string;
}

/** Class string of the popup, shared with NavMenu's flyouts. */
export const menuPopupClass = cn(
  "max-h-(--available-height) min-w-48 overflow-y-auto rounded-md border border-rule bg-paper-card p-1 font-body text-ink shadow-2 outline-none",
  "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
);

const itemClass = (danger?: boolean) =>
  cn(
    "flex min-h-hit cursor-pointer items-center gap-3 rounded-sm px-3 py-2 text-body no-underline outline-none select-none",
    "[&_svg]:size-icon [&_svg]:shrink-0",
    danger ? "text-danger data-highlighted:bg-danger-soft" : "text-ink data-highlighted:bg-paper-shade",
    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
  );

function ItemBody({ item }: { item: DropdownMenuItem }) {
  return (
    <>
      {item.icon && (
        <span aria-hidden className={cn("inline-flex", item.danger ? "text-danger" : "text-ink-soft")}>
          {item.icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.shortcut && (
        <span aria-hidden className="shrink-0 text-small text-ink-faint">
          {item.shortcut}
        </span>
      )}
    </>
  );
}

function Item({ item }: { item: DropdownMenuItem }) {
  if (item.checked !== undefined) {
    return (
      <Menu.CheckboxItem
        checked={item.checked}
        onCheckedChange={() => item.onClick?.()}
        disabled={item.disabled}
        label={item.label}
        closeOnClick
        className={itemClass(item.danger)}
      >
        <ItemBody item={item} />
        <Menu.CheckboxItemIndicator keepMounted className="flex shrink-0 text-accent data-unchecked:invisible">
          <CheckIcon aria-hidden />
        </Menu.CheckboxItemIndicator>
      </Menu.CheckboxItem>
    );
  }
  if ((item.href !== undefined || item.render !== undefined) && !item.disabled) {
    return (
      <Menu.LinkItem
        href={item.href}
        render={item.render}
        label={item.label}
        onClick={item.onClick}
        closeOnClick
        aria-current={item.current ? "page" : undefined}
        className={cn(itemClass(item.danger), item.current && "font-semibold text-accent")}
      >
        <ItemBody item={item} />
      </Menu.LinkItem>
    );
  }
  return (
    <Menu.Item onClick={item.onClick} disabled={item.disabled} label={item.label} className={itemClass(item.danger)}>
      <ItemBody item={item} />
    </Menu.Item>
  );
}

/** The entries of a menu popup, shared with NavMenu's flyouts. */
export function MenuEntries({ items }: { items: readonly DropdownMenuEntry[] }) {
  return (
    <>
      {items.map((entry, i) => {
        if (entry.type === "divider") return <Menu.Separator key={i} className="-mx-1 my-1 h-px bg-rule" />;
        if (entry.type === "group") {
          return (
            <Menu.Group key={i}>
              <Menu.GroupLabel className="px-3 pt-2 pb-1 text-caption text-ink-faint">{entry.label}</Menu.GroupLabel>
              {entry.items.map((item, j) => (
                <Item key={j} item={item} />
              ))}
            </Menu.Group>
          );
        }
        return <Item key={i} item={entry} />;
      })}
    </>
  );
}

/**
 * A short list of commands that opens from a trigger: a "⋯" button, a split button's arrow, a right-click. Base UI
 * Menu: ↑↓ move, Home / End, type-ahead, Enter / Space activate, Esc closes and returns focus. Spec:
 * docs/components/dropdown-menu.md.
 */
export function DropdownMenu({
  items,
  children,
  openOn = "click",
  side = "bottom",
  align = "start",
  open,
  defaultOpen,
  onOpenChange,
  label,
}: DropdownMenuProps) {
  const popup = (
    <Menu.Popup aria-label={label} className={menuPopupClass}>
      <MenuEntries items={items} />
    </Menu.Popup>
  );
  if (openOn === "context") {
    return (
      <ContextMenu.Root open={open} defaultOpen={defaultOpen} onOpenChange={(v) => onOpenChange?.(v)}>
        <ContextMenu.Trigger render={children} />
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="z-50 outline-none">{popup}</ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    );
  }
  return (
    <Menu.Root open={open} defaultOpen={defaultOpen} onOpenChange={(v) => onOpenChange?.(v)}>
      <Menu.Trigger render={children} openOnHover={openOn === "hover"} />
      <Menu.Portal>
        <Menu.Positioner side={side} align={align} sideOffset={tokens.space.unit} className="z-50 outline-none">
          {popup}
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
