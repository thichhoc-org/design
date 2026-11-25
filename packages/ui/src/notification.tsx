"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { useCallback, type ReactNode } from "react";

import { Button } from "./button.js";
import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CircleAlertIcon, CircleCheckIcon, CloseIcon, InfoIcon, TriangleAlertIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export type NotificationTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationOptions {
  title: string;
  body?: string;
  tone?: NotificationTone;
  /** Up to two. Pressing one runs it and closes the card. With actions the card stays until closed. */
  actions?: NotificationAction[];
  /** Auto-dismiss delay in ms; 0 = stays until closed. Default 8000, or 0 with actions. */
  duration?: number;
}

/** Auto-dismiss delay of a notification without actions (ms): longer than a toast, it has a title and a body. */
export const NOTIFICATION_DURATION = 8000;

interface NotificationData {
  tone: NotificationTone;
  actions: NotificationAction[];
}

const manager = BaseToast.createToastManager<NotificationData>();

/**
 * Show a notification card — stacked in the top-end corner (top on phones): `notification({ title: "Bài nộp mới",
 * body: "Lan Anh vừa nộp bài.", actions: [{ label: "Xem bài", onClick: open }] })`. Needs an `AppProvider` (or
 * `NotificationProvider`) mounted. Returns the id. Spec: docs/components/notification.md.
 */
export function notification({ title, body, tone = "neutral", actions = [], duration }: NotificationOptions): string {
  return manager.add({
    title,
    description: body,
    type: tone,
    priority: tone === "warning" || tone === "danger" ? "high" : "low",
    timeout: duration ?? (actions.length > 0 ? 0 : NOTIFICATION_DURATION),
    data: { tone, actions: actions.slice(0, 2) },
  });
}

/** Close a notification by id; with no id, close all. */
notification.close = (id?: string): void => {
  manager.close(id);
};

/** The same `notification` function as a hook. */
export function useNotification(): typeof notification {
  return useCallback(notification, []);
}

export interface NotificationProviderProps {
  children?: ReactNode;
  /** Most cards on screen at once; a newer one pushes out the oldest. */
  limit?: number;
  /** Accessible name of the region. Defaults to the locale's "Bảng thông báo". */
  label?: string;
  /** Accessible name of each card's close button. Defaults to the locale's "Đóng". */
  closeLabel?: string;
}

/** Hosts `notification()`. `AppProvider` mounts one; mount it yourself only without `AppProvider`. */
export function NotificationProvider({ children, limit = 3, label, closeLabel }: NotificationProviderProps) {
  const t = useStrings();
  return (
    <BaseToast.Provider toastManager={manager} limit={limit}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport
          aria-label={label ?? t.notificationRegion}
          className={cn(
            "fixed inset-x-4 top-[calc(env(safe-area-inset-top)+var(--space-unit)*4)] z-50 flex flex-col gap-2 outline-none",
            "sm:start-auto sm:end-6 sm:top-6 sm:w-[calc(var(--space-unit)*90)]",
          )}
        >
          <NotificationList closeLabel={closeLabel ?? t.close} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

const glyphs: Record<NotificationTone, ReactNode> = {
  neutral: null,
  info: <InfoIcon aria-hidden className="size-icon shrink-0 text-accent" />,
  success: <CircleCheckIcon aria-hidden className="size-icon shrink-0 text-success" />,
  warning: <TriangleAlertIcon aria-hidden className="size-icon shrink-0 text-warning" />,
  danger: <CircleAlertIcon aria-hidden className="size-icon shrink-0 text-danger" />,
};

function NotificationList({ closeLabel }: { closeLabel: string }) {
  const { toasts } = BaseToast.useToastManager<NotificationData>();
  return toasts.map((n) => {
    const tone = n.data?.tone ?? "neutral";
    const actions = n.data?.actions ?? [];
    return (
      <BaseToast.Root
        key={n.id}
        toast={n}
        swipeDirection={["up", "right"]}
        className={cn(
          "flex items-start gap-3 rounded-lg border border-rule bg-paper-card py-3 ps-4 pe-1 font-body text-ink shadow-3",
          focusRing,
          "transition-[opacity,translate] duration-(--duration-base) ease-enter",
          "data-starting-style:-translate-y-4 data-starting-style:opacity-0 sm:data-starting-style:translate-x-4 sm:data-starting-style:translate-y-0",
          "data-ending-style:opacity-0 data-ending-style:ease-exit data-limited:hidden",
        )}
      >
        {glyphs[tone] && <span className="flex h-[calc(1lh)] items-center text-label">{glyphs[tone]}</span>}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <BaseToast.Title render={<p />} className="text-label text-ink" />
          <BaseToast.Description render={<p />} className="text-small text-ink-soft empty:hidden" />
          {actions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {actions.map((a, i) => (
                <Button
                  key={i}
                  size="sm"
                  variant={i === actions.length - 1 ? "primary" : "secondary"}
                  onClick={() => {
                    manager.close(n.id);
                    a.onClick();
                  }}
                >
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        <BaseToast.Close
          aria-label={closeLabel}
          className={cn(
            "-my-2 grid size-hit shrink-0 cursor-pointer place-items-center rounded-pill text-ink-soft hover:bg-paper-shade",
            transitionColors,
            focusRing,
          )}
        >
          <CloseIcon aria-hidden className="size-icon-sm" />
        </BaseToast.Close>
      </BaseToast.Root>
    );
  });
}
