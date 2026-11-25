"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

import { baseSide, POPUP_COLLISION_PADDING, POPUP_OFFSET, TOOLTIP_DELAY, type PopupSide } from "./popup.js";

export interface TooltipProps {
  /**
   * The trigger: one element that takes a ref (a Button, an IconButton, a link). It must already carry the same
   * words — visible text or `label` — because touch and screen-reader users never see the tooltip.
   */
  children: ReactElement;
  /** A few words: "Sao chép liên kết". */
  content: ReactNode;
  /** Above (default), below, or beside the trigger; flips when there is no room. */
  side?: PopupSide;
  /** Hover delay in ms (500). Keyboard focus shows it at once. */
  delay?: number;
  /** Never opens. */
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A short hint shown on hover (after `delay`) and on keyboard focus. Visual only: never the only place information
 * lives. Spec: docs/components/tooltip.md.
 */
export function Tooltip({ children, content, side = "top", delay = TOOLTIP_DELAY, disabled = false, open, onOpenChange }: TooltipProps) {
  return (
    <BaseTooltip.Root open={open} onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined} disabled={disabled}>
      <BaseTooltip.Trigger render={children} delay={delay} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          side={baseSide[side]}
          sideOffset={POPUP_OFFSET}
          collisionPadding={POPUP_COLLISION_PADDING}
          className="z-50"
        >
          <BaseTooltip.Popup
            role="tooltip"
            className={
              "max-w-[min(calc(var(--space-unit)*60),calc(100vw-2*var(--space-gutter)))] rounded-sm bg-ink px-2 py-1.5 font-body text-small text-paper " +
              "origin-(--transform-origin) transition-opacity duration-(--duration-fast) ease-enter " +
              "data-ending-style:opacity-0 data-ending-style:ease-exit data-instant:transition-none data-starting-style:opacity-0"
            }
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
