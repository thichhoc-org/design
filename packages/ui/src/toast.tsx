"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { useCallback, type ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CircleAlertIcon, CircleCheckIcon, CloseIcon } from "./icons.js";
import { Spinner } from "./spinner.js";
import { useStrings } from "./theme-provider.js";

/** `loading` (#35): a spinner, and the toast stays until it is updated or closed. */
export type ToastTone = "neutral" | "success" | "danger" | "loading";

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
  /** Override the auto-dismiss delay in ms. 0 = stays until closed. A `loading` toast never times out. */
  timeout?: number;
}

/** A message for each outcome of `toast.promise`: a string, or one computed from the value / error. */
export interface ToastPromiseMessages<Value> {
  loading: string;
  success: string | ((value: Value) => string);
  error: string | ((error: unknown) => string);
}

/** Auto-dismiss delays (ms): 4 s plain, 8 s with an action so there is time to reach it. */
export const TOAST_TIMEOUT = { plain: 4000, withAction: 8000 } as const;

const manager = BaseToast.createToastManager();

/** The Base UI fields for `options`; `id` is the toast the action closes. */
function fields(id: () => string, { message, tone = "neutral", action, timeout }: ToastOptions) {
  return {
    title: message,
    type: tone,
    timeout: tone === "loading" ? 0 : (timeout ?? (action ? TOAST_TIMEOUT.withAction : TOAST_TIMEOUT.plain)),
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            manager.close(id());
            action.onClick();
          },
        }
      : undefined,
  };
}

function add(options: ToastOptions): string {
  const id: string = manager.add(fields(() => id, options));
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

/**
 * Replace a toast's content in place — the same toast, re-announced, its timer restarted: a `loading` toast turning
 * into its result. Fields left out are cleared to their defaults (pass the whole new toast).
 */
toast.update = (id: string, options: ToastOptions | string): void => {
  const next = typeof options === "string" ? { message: options } : options;
  manager.update(id, fields(() => id, next));
};

/**
 * A `loading` toast for `promise`, updated to `success` or `danger` when it settles. Returns the promise itself, so
 * `await toast.promise(save(), { loading: "Đang lưu…", success: "Đã lưu", error: "Không lưu được" })` still throws.
 */
toast.promise = <Value,>(promise: Promise<Value>, messages: ToastPromiseMessages<Value>): Promise<Value> => {
  const id = add({ message: messages.loading, tone: "loading" });
  return promise.then(
    (value) => {
      const m = messages.success;
      toast.update(id, { message: typeof m === "function" ? m(value) : m, tone: "success" });
      return value;
    },
    (error: unknown) => {
      const m = messages.error;
      toast.update(id, { message: typeof m === "function" ? m(error) : m, tone: "danger" });
      throw error;
    },
  );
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
          className={cn(
            "fixed inset-x-4 z-50 mx-auto flex max-w-app flex-col-reverse gap-2 outline-none",
            // above the home indicator and, on phones, a bottom navigation bar (--th-bottom-bar, styles.css)
            "bottom-[calc(var(--th-bottom-bar,0px)+env(safe-area-inset-bottom)+var(--space-unit)*4)]",
            "sm:bottom-[calc(var(--th-bottom-bar,0px)+env(safe-area-inset-bottom)+var(--space-unit)*6)]",
          )}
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
  loading: <Spinner label={null} className="text-accent" />,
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
