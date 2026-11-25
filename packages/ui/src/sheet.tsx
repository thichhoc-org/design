"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";
import { iconButtonClass } from "./icon-button.js";
import { CloseIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

/**
 * `bottom`: a bottom sheet (phones). `end`: a side drawer on the inline-end edge (wide screens). `top`, `start` (#35):
 * a full-width panel from the top; the mirror of `end`.
 */
export type SheetSide = "bottom" | "end" | "top" | "start";

/**
 * (#35) start/end: width app · reader · page · the screen. bottom/top: `sm` fits the content up to 90 %, `md` at
 * least half the screen, `lg` 90 %, `full` the screen.
 */
export type SheetSize = "sm" | "md" | "lg" | "full";

export interface SheetProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the sheet. */
  trigger?: ReactElement;
  title: ReactNode;
  children?: ReactNode;
  side?: SheetSide;
  /** Esc and scrim click close it (default). */
  dismissible?: boolean;
  /** Accessible name of the close button. */
  closeLabel?: string;
  size?: SheetSize;
  /** Footer pinned under the scrolling body: one or two Buttons, sharing the width. */
  actions?: ReactNode;
}

// A nested sheet open on top: the parent steps back (#35) — sides move 6 units toward the centre, top / bottom
// sheets scale to 95 %.
const sides: Record<SheetSide, string> = {
  bottom: cn(
    "inset-x-0 bottom-0 mx-auto w-full rounded-t-sheet border-x border-t",
    "data-ending-style:translate-y-full data-starting-style:translate-y-full",
    "origin-bottom data-nested-dialog-open:scale-95",
  ),
  top: cn(
    "inset-x-0 top-0 w-full rounded-b-sheet border-x border-b pt-[env(safe-area-inset-top)]",
    "data-ending-style:-translate-y-full data-starting-style:-translate-y-full",
    "origin-top data-nested-dialog-open:scale-95",
  ),
  end: cn(
    "inset-y-0 end-0 h-dvh w-full border-s",
    "data-ending-style:translate-x-full data-starting-style:translate-x-full",
    "rtl:data-ending-style:-translate-x-full rtl:data-starting-style:-translate-x-full",
    "data-nested-dialog-open:-translate-x-6 rtl:data-nested-dialog-open:translate-x-6",
  ),
  start: cn(
    "inset-y-0 start-0 h-dvh w-full border-e",
    "data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
    "rtl:data-ending-style:translate-x-full rtl:data-starting-style:translate-x-full",
    "data-nested-dialog-open:translate-x-6 rtl:data-nested-dialog-open:-translate-x-6",
  ),
};

const sideSizes: Record<SheetSize, string> = { sm: "max-w-app", md: "max-w-reader", lg: "max-w-page", full: "max-w-none" };
const edgeSizes: Record<SheetSize, string> = {
  sm: "max-h-[90dvh]",
  md: "max-h-[90dvh] min-h-[50dvh]",
  lg: "h-[90dvh]",
  full: "h-dvh rounded-none border-0 pt-[env(safe-area-inset-top)]",
};

/** A panel that slides in from the bottom or the end edge, modal like a Dialog. Spec: docs/components/sheet.md. */
export function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  children,
  side = "bottom",
  dismissible = true,
  closeLabel,
  size = "sm",
  actions,
}: SheetProps) {
  const t = useStrings();
  closeLabel ??= t.close;
  return (
    <BaseDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next, details) => {
        if (!next && !dismissible && (details.reason === "escape-key" || details.reason === "outside-press" || details.reason === "focus-out")) {
          details.cancel();
          return;
        }
        onOpenChange?.(next);
      }}
      disablePointerDismissal={!dismissible}
    >
      {trigger && <BaseDialog.Trigger render={trigger} />}
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className={cn(
            "fixed inset-0 z-50 bg-scrim/45",
            "transition-opacity duration-(--duration-slow) ease-standard",
            "data-ending-style:opacity-0 data-starting-style:opacity-0",
          )}
        />
        <BaseDialog.Popup
          className={cn(
            "fixed z-50 flex flex-col border-rule bg-paper-card font-body text-ink shadow-3 outline-none",
            "transition-transform duration-(--duration-slow) ease-enter data-ending-style:ease-exit",
            sides[side],
            side === "start" || side === "end" ? sideSizes[size] : edgeSizes[size],
            side === "bottom" && size !== "full" && "max-w-app",
          )}
        >
          {side === "bottom" && <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-pill bg-rule-strong" />}
          <div className="flex shrink-0 items-center gap-3 py-2 ps-6 pe-3">
            <BaseDialog.Title className="min-w-0 flex-1 truncate text-title text-ink">{title}</BaseDialog.Title>
            {dismissible && (
              <BaseDialog.Close aria-label={closeLabel} className={iconButtonClass()}>
                <CloseIcon aria-hidden />
              </BaseDialog.Close>
            )}
          </div>
          <div className={cn("min-h-0 flex-1 overflow-y-auto px-6", actions ? "pb-4" : "pb-6")}>{children}</div>
          {actions && (
            <div className="flex shrink-0 gap-2 border-t border-rule px-6 pt-4 pb-[calc(var(--space-unit)*6+env(safe-area-inset-bottom))] [&>*]:flex-1">
              {actions}
            </div>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
