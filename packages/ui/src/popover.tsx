"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";
import { iconButtonClass } from "./icon-button.js";
import { CloseIcon } from "./icons.js";
import { baseSide, POPUP_COLLISION_PADDING, POPUP_OFFSET, popupSurfaceClass, TOOLTIP_DELAY, type PopupSide } from "./popup.js";
import { useStrings } from "./theme-provider.js";

/** `click` (default) or `hover`; a hover popover still opens on click, tap and Enter, so everyone reaches it. */
export type PopoverTrigger = "click" | "hover";

export interface PopoverProps {
  /** The trigger: one element, usually a Button. */
  children: ReactElement;
  /** Names the popup; with it, a close button shows. */
  title?: ReactNode;
  /** The rich content: text, links, a small form. */
  content: ReactNode;
  /** Accessible name when there is no `title`. */
  label?: string;
  trigger?: PopoverTrigger;
  /** Below (default), above, or beside the trigger; flips when there is no room. */
  side?: PopupSide;
  /** Accessible name of the close button. Defaults to the locale's "Đóng". */
  closeLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Layout only, on the card. */
  className?: string;
}

/**
 * A small floating card anchored to its trigger, for content a person may need to read or act on. Works with touch
 * and screen readers, unlike Tooltip. Spec: docs/components/popover.md.
 */
export function Popover({
  children,
  title,
  content,
  label,
  trigger = "click",
  side = "bottom",
  closeLabel,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: PopoverProps) {
  const t = useStrings();
  return (
    <BasePopover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}>
      <BasePopover.Trigger render={children} openOnHover={trigger === "hover"} delay={TOOLTIP_DELAY} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side={baseSide[side]}
          sideOffset={POPUP_OFFSET}
          collisionPadding={POPUP_COLLISION_PADDING}
          className="z-50"
        >
          <BasePopover.Popup aria-label={title ? undefined : label} className={cn(popupSurfaceClass, "gap-2", className)}>
            {title && (
              <div className="flex items-start gap-2">
                <BasePopover.Title className="min-w-0 flex-1 pt-1.5 text-label text-ink">{title}</BasePopover.Title>
                <BasePopover.Close aria-label={closeLabel ?? t.close} className={cn(iconButtonClass({ size: "sm" }), "-mt-1 -mr-2")}>
                  <CloseIcon aria-hidden />
                </BasePopover.Close>
              </div>
            )}
            <div className="text-small text-ink-soft">{content}</div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
