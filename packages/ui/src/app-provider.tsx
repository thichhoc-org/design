"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { Button } from "./button.js";
import { Dialog, type DialogTone } from "./dialog.js";
import { NotificationProvider } from "./notification.js";
import { ThemeProvider, useStrings, type ThemeProviderProps } from "./theme-provider.js";
import { ToastProvider } from "./toast.js";

export interface ConfirmOptions {
  title: ReactNode;
  body?: ReactNode;
  /** The confirming button. Defaults to the locale's "Đồng ý"; prefer a verb ("Xoá lớp"). */
  confirmLabel?: string;
  /** Defaults to the locale's "Huỷ". */
  cancelLabel?: string;
  /** The confirming button is a `danger` Button: the step before a destructive action. */
  danger?: boolean;
  /**
   * (#35) Runs on the confirming button. A promise keeps the dialog open with the button loading (cancel, Esc and the
   * scrim do nothing meanwhile): resolved → it closes and the helper resolves; rejected → it stays open, buttons
   * enabled again, for a retry or a cancel (show the error yourself).
   */
  onConfirm?: () => unknown;
}

export type AlertOptions = Omit<ConfirmOptions, "cancelLabel" | "danger">;

export interface DialogApi {
  /** Ask a yes/no question. Resolves `true` on confirm, `false` on cancel, Esc or a scrim click. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Tell the user something that needs an acknowledgement. Resolves when it closes. */
  alert: (options: AlertOptions) => Promise<void>;
  /** (#35) An `alert` with an info icon. */
  info: (options: AlertOptions) => Promise<void>;
  /** (#35) An `alert` with a success icon: a flow finished. */
  success: (options: AlertOptions) => Promise<void>;
  /** (#35) An `alert` with a warning icon. */
  warning: (options: AlertOptions) => Promise<void>;
  /** (#35) An `alert` with a danger icon: something failed. */
  error: (options: AlertOptions) => Promise<void>;
}

interface Request {
  kind: "confirm" | "alert";
  tone?: DialogTone;
  options: ConfirmOptions;
  resolve: (ok: boolean) => void;
}

const DialogContext = createContext<DialogApi | null>(null);

/** The one dialog the host shows at a time; later requests wait their turn. */
function DialogHost({ children }: { children: ReactNode }) {
  const t = useStrings();
  const [queue, setQueue] = useState<Request[]>([]);
  // The last request stays rendered, closed, so its exit transition can run.
  const [last, setLast] = useState<Request | null>(null);
  const current = queue[0];
  const shown = current ?? last;

  // The request whose onConfirm is running: its buttons are busy and it cannot be dismissed.
  const [busy, setBusy] = useState<Request | null>(null);

  const push = useCallback((r: Request) => setQueue((q) => [...q, r]), []);
  const api = useMemo<DialogApi>(() => {
    const alert = (tone?: DialogTone) => (options: AlertOptions) =>
      new Promise<void>((resolve) => push({ kind: "alert", tone, options, resolve: () => resolve() }));
    return {
      confirm: (options) => new Promise<boolean>((resolve) => push({ kind: "confirm", options, resolve })),
      alert: alert(),
      info: alert("info"),
      success: alert("success"),
      warning: alert("warning"),
      error: alert("danger"),
    };
  }, [push]);

  const close = (request: Request, ok: boolean) => {
    request.resolve(ok);
    setLast(request);
    // Only the request being answered leaves; a second close of the same one is a no-op.
    setQueue((q) => (q[0] === request ? q.slice(1) : q));
  };

  const confirm = async (request: Request) => {
    const run = request.options.onConfirm;
    if (!run) return close(request, true);
    setBusy(request);
    try {
      await run();
    } catch {
      setBusy(null); // stays open: retry or cancel
      return;
    }
    setBusy(null);
    close(request, true);
  };
  const pending = current !== undefined && busy === current;

  return (
    <DialogContext.Provider value={api}>
      {children}
      {shown && (
        <Dialog
          open={current !== undefined}
          onOpenChange={(next) => {
            if (!next && current && !pending) close(current, false);
          }}
          dismissible={!pending}
          tone={shown.tone}
          title={shown.options.title}
          body={shown.options.body}
          actions={
            <>
              {shown.kind === "confirm" && (
                <Button variant="secondary" disabled={pending} onClick={() => current && close(current, false)}>
                  {shown.options.cancelLabel ?? t.cancel}
                </Button>
              )}
              <Button
                variant={shown.options.danger ? "danger" : "primary"}
                loading={pending}
                onClick={() => current && !pending && void confirm(current)}
              >
                {shown.options.confirmLabel ?? t.confirm}
              </Button>
            </>
          }
        />
      )}
    </DialogContext.Provider>
  );
}

export interface AppProviderProps extends ThemeProviderProps {
  children?: ReactNode;
}

/**
 * The root of an app: `ThemeProvider` plus the hosts the imperative APIs draw into — toasts (`toast()`, `useToast()`),
 * notifications (`notification()`) and dialogs (`useDialog()`). Mount it once in the root layout. Spec: docs/components/app-provider.md.
 */
export function AppProvider({ children, ...theme }: AppProviderProps) {
  return (
    <ThemeProvider {...theme}>
      <ToastProvider>
        <NotificationProvider>
          <DialogHost>{children}</DialogHost>
        </NotificationProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

/**
 * `const dialog = useDialog(); if (await dialog.confirm({ title: "Xoá lớp 7A?", danger: true })) …` — for the
 * confirmations and notices that do not deserve their own `<Dialog>` in the tree. Needs an `AppProvider` above.
 */
export function useDialog(): DialogApi {
  const api = useContext(DialogContext);
  if (!api) throw new Error("useDialog() needs an <AppProvider> above it.");
  return api;
}
