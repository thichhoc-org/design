"use client";

import { Popover } from "@base-ui/react/popover";
import { useRef, useState, type ReactElement, type ReactNode } from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import { CircleHelpIcon, TriangleAlertIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export type PopconfirmSide = "top" | "bottom";

export interface PopconfirmProps {
  /** The trigger: one element, usually a Button ("Xoá"). */
  children: ReactElement;
  /** The question, short: "Xoá thẻ này?". Names the popup. */
  title: ReactNode;
  /** One sentence of consequence. */
  body?: ReactNode;
  /** Defaults to the locale's "Đồng ý"; prefer a verb ("Xoá"). */
  confirmLabel?: string;
  /** Defaults to the locale's "Huỷ". */
  cancelLabel?: string;
  /** Danger confirm button and a warning icon; focus starts on cancel. */
  danger?: boolean;
  /**
   * Runs on confirm. A promise keeps the popup open with the button loading; it closes when the promise resolves and
   * stays open (buttons enabled again) when it rejects.
   */
  onConfirm?: () => unknown;
  /** Cancel, Esc or a press outside. */
  onCancel?: () => void;
  /** Above (default) or below the trigger; flips when there is no room. */
  side?: PopconfirmSide;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A small confirmation next to the control that asked for it. Spec: docs/components/popconfirm.md.
 */
export function Popconfirm({
  children,
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel,
  side = "top",
  open: openProp,
  onOpenChange,
}: PopconfirmProps) {
  const t = useStrings();
  const [inner, setInner] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = openProp ?? inner;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next);
    onOpenChange?.(next);
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm?.();
    } catch {
      setBusy(false); // stays open: retry or cancel
      return;
    }
    setBusy(false);
    setOpen(false);
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) onCancel?.();
        setOpen(next);
      }}
    >
      <Popover.Trigger render={children} />
      <Popover.Portal>
        <Popover.Positioner side={side} sideOffset={8} collisionPadding={16} className="z-50">
          <Popover.Popup
            initialFocus={danger ? cancelRef : confirmRef}
            className={cn(
              "flex w-[min(calc(var(--space-unit)*80),calc(100vw-2*var(--space-gutter)))] flex-col gap-3 rounded-lg border border-rule bg-paper-card p-4 font-body text-ink shadow-2 outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-fast) ease-enter",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:ease-exit",
              "data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-[1lh] items-center text-label">
                {danger ? (
                  <TriangleAlertIcon aria-hidden className="size-icon text-danger" />
                ) : (
                  <CircleHelpIcon aria-hidden className="size-icon text-accent" />
                )}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Popover.Title className="text-label text-ink">{title}</Popover.Title>
                {body && (
                  <Popover.Description render={<div />} className="text-small text-ink-soft">
                    {body}
                  </Popover.Description>
                )}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button ref={cancelRef} size="sm" variant="secondary" disabled={busy} onClick={() => !busy && (onCancel?.(), setOpen(false))}>
                {cancelLabel ?? t.cancel}
              </Button>
              <Button ref={confirmRef} size="sm" variant={danger ? "danger" : "primary"} loading={busy} onClick={() => void confirm()}>
                {confirmLabel ?? t.confirm}
              </Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
