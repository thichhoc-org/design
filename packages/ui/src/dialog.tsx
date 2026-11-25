"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";
import { iconButtonClass } from "./icon-button.js";
import { CloseIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export interface DialogProps {
  /** Controlled open state. Leave out (with `trigger`) for an uncontrolled dialog. */
  open?: boolean;
  defaultOpen?: boolean;
  /** Called with `false` on Esc, scrim click and the close button (when dismissible), and from your own actions. */
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the dialog, e.g. `<Button>Xoá lớp</Button>`. */
  trigger?: ReactElement;
  title: ReactNode;
  /** The message, read as the dialog's description. */
  body?: ReactNode;
  /** Extra content under the body: a form, a list. */
  children?: ReactNode;
  /** One or two Buttons, end-aligned; the primary one last. Wrap one in `<DialogClose>` to close on press. */
  actions?: ReactNode;
  /**
   * Esc, scrim click and the close button close it. Set `false` while the dialog's own work is running, or for a
   * choice that must be answered.
   */
  dismissible?: boolean;
  /** Accessible name of the close button. Defaults to the locale's "Đóng". */
  closeLabel?: string;
}

/**
 * A modal for a short task or a confirmation: focus trapped inside, Esc closes, scrim behind, focus returns to the
 * trigger on close. Spec: docs/components/dialog.md.
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  body,
  children,
  actions,
  dismissible = true,
  closeLabel,
}: DialogProps) {
  const t = useStrings();
  closeLabel ??= t.close;
  return (
    <BaseDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next, details) => {
        // A non-dismissible dialog ignores Esc and outside presses (its header close button is hidden). An explicit
        // DialogClose in `actions` and the controlling state still close it.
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
            "transition-opacity duration-(--duration-base) ease-standard",
            "data-ending-style:opacity-0 data-starting-style:opacity-0",
          )}
        />
        <BaseDialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2*var(--space-gutter))] w-[calc(100%-2*var(--space-gutter))] max-w-app -translate-1/2 flex-col",
            "rounded-sheet border border-rule bg-paper-card font-body text-ink shadow-3 outline-none",
            "transition-[opacity,scale] duration-(--duration-slow) ease-enter",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:ease-exit",
            "data-starting-style:scale-95 data-starting-style:opacity-0",
          )}
        >
          <div className="flex shrink-0 items-start gap-3 px-6 pt-6 pb-2">
            <BaseDialog.Title className="min-w-0 flex-1 pt-1.5 text-title text-ink">{title}</BaseDialog.Title>
            {dismissible && (
              <BaseDialog.Close aria-label={closeLabel} className={cn(iconButtonClass({ size: "sm" }), "-mt-0.5 -mr-2")}>
                <CloseIcon aria-hidden />
              </BaseDialog.Close>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
            {body && <BaseDialog.Description render={<div />} className="text-body text-ink-soft">{body}</BaseDialog.Description>}
            {children && <div className={cn(body !== undefined && "mt-4")}>{children}</div>}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-rule px-6 py-4">{actions}</div>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** Wrap an action so pressing it closes the dialog: `<DialogClose render={<Button variant="secondary">Huỷ</Button>} />`. */
export const DialogClose = BaseDialog.Close;
