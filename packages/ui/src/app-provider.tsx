"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { Button } from "./button.js";
import { Dialog } from "./dialog.js";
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
}

export type AlertOptions = Omit<ConfirmOptions, "cancelLabel" | "danger">;

export interface DialogApi {
  /** Ask a yes/no question. Resolves `true` on confirm, `false` on cancel, Esc or a scrim click. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Tell the user something that needs an acknowledgement. Resolves when it closes. */
  alert: (options: AlertOptions) => Promise<void>;
}

interface Request {
  kind: "confirm" | "alert";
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

  const push = useCallback((r: Request) => setQueue((q) => [...q, r]), []);
  const api = useMemo<DialogApi>(
    () => ({
      confirm: (options) => new Promise<boolean>((resolve) => push({ kind: "confirm", options, resolve })),
      alert: (options) =>
        new Promise<void>((resolve) => push({ kind: "alert", options, resolve: () => resolve() })),
    }),
    [push],
  );

  const close = (request: Request, ok: boolean) => {
    request.resolve(ok);
    setLast(request);
    // Only the request being answered leaves; a second close of the same one is a no-op.
    setQueue((q) => (q[0] === request ? q.slice(1) : q));
  };

  return (
    <DialogContext.Provider value={api}>
      {children}
      {shown && (
        <Dialog
          open={current !== undefined}
          onOpenChange={(next) => {
            if (!next && current) close(current, false);
          }}
          title={shown.options.title}
          body={shown.options.body}
          actions={
            <>
              {shown.kind === "confirm" && (
                <Button variant="secondary" onClick={() => current && close(current, false)}>
                  {shown.options.cancelLabel ?? t.cancel}
                </Button>
              )}
              <Button variant={shown.options.danger ? "danger" : "primary"} onClick={() => current && close(current, true)}>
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
 * The root of an app: `ThemeProvider` plus the hosts the imperative APIs draw into — toasts (`toast()`, `useToast()`)
 * and dialogs (`useDialog()`). Mount it once in the root layout. Spec: docs/components/app-provider.md.
 */
export function AppProvider({ children, ...theme }: AppProviderProps) {
  return (
    <ThemeProvider {...theme}>
      <ToastProvider>
        <DialogHost>{children}</DialogHost>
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
