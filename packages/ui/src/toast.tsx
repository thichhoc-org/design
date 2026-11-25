"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { useCallback, type ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CircleAlertIcon, CircleCheckIcon, CloseIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export type ToastTone = "neutral" | "success" | "danger";

export interface ToastAction {
  /** Usually "Hoàn tác". */
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  /** One action. A toast with an action stays twice as long. */
  action?: ToastAction;
  /** Override the auto-dismiss delay in ms. */
  timeout?: number;
}

/** Auto-dismiss delays (ms): 4 s plain, 8 s with an action so there is time to reach it. */
export const TOAST_TIMEOUT = { plain: 4000, withAction: 8000 } as const;

const manager = BaseToast.createToastManager();

function add({ message, tone = "neutral", action, timeout }: ToastOptions): string {
  const id: string = manager.add({
    title: message,
    type: tone,
    timeout: timeout ?? (action ? TOAST_TIMEOUT.withAction : TOAST_TIMEOUT.plain),
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            manager.close(id);
            action.onClick();
          },
        }
      : undefined,
  });
  return id;
}

/**
 * Show a toast from anywhere — an event handler, a server action result, code outside React:
 * `toast({ message: "Đã lưu", tone: "success" })`. Needs one `<ToastProvider>` mounted. Returns the toast id.
 */
export function toast(options: ToastOptions | string): string {
  return add(typeof options === "string" ? { message: options } : options);
}

/** Close a toast early by id; with no id, close all. */
toast.dismiss = (id?: string): void => {
  manager.close(id);
};

/** The same `toast` function as a hook, for code that prefers hooks. */
export function useToast(): typeof toast {
  return useCallback(toast, []);
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Accessible name of the toast region (F6 jumps to it). Defaults to the locale's "Thông báo". */
  label?: string;
  /** Accessible name of each toast's close button. Defaults to the locale's "Đóng". */
  closeLabel?: string;
}

/** Mount once near the root (the app layout). Toasts stack at the bottom centre, above everything. */
export function ToastProvider({ children, label, closeLabel }: ToastProviderProps) {
  const t = useStrings();
  label ??= t.notifications;
  closeLabel ??= t.close;
  return (
    <BaseToast.Provider toastManager={manager} limit={3}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport
          aria-label={label}
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-app flex-col-reverse gap-2 outline-none sm:bottom-6"
        >
          <ToastList closeLabel={closeLabel} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

const glyphs: Record<ToastTone, ReactNode> = {
  neutral: null,
  success: <CircleCheckIcon aria-hidden className="size-icon shrink-0 text-success" />,
  danger: <CircleAlertIcon aria-hidden className="size-icon shrink-0 text-danger" />,
};

function ToastList({ closeLabel }: { closeLabel: string }) {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((t) => (
    <BaseToast.Root
      key={t.id}
      toast={t}
      className={cn(
        "flex min-h-hit items-center gap-3 rounded-lg border border-rule bg-paper-card py-2 pr-2 pl-4 font-body text-small text-ink shadow-3",
        focusRing,
        "transition-[opacity,translate] duration-(--duration-base) ease-enter",
        "data-starting-style:translate-y-4 data-starting-style:opacity-0",
        "data-ending-style:opacity-0 data-ending-style:ease-exit data-limited:hidden",
      )}
    >
      {glyphs[(t.type as ToastTone | undefined) ?? "neutral"]}
      <BaseToast.Title render={<p />} className="min-w-0 flex-1 py-1" />
      <BaseToast.Action
        className={cn(
          "h-control-sm shrink-0 cursor-pointer rounded-md px-3 text-label text-accent hover:bg-accent-soft",
          transitionColors,
          focusRing,
        )}
      />
      <BaseToast.Close
        aria-label={closeLabel}
        className={cn(
          "grid size-control-sm shrink-0 cursor-pointer place-items-center rounded-pill text-ink-soft hover:bg-paper-shade",
          transitionColors,
          focusRing,
        )}
      >
        <CloseIcon aria-hidden className="size-icon-sm" />
      </BaseToast.Close>
    </BaseToast.Root>
  ));
}
