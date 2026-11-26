"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { cn } from "./cn.js";
import { frameClass } from "./frame.js";
import { IconButton } from "./icon-button.js";
import { CircleAlertIcon, CircleCheckIcon, CloseIcon, InfoIcon, TriangleAlertIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";

export type BannerTone = "info" | "success" | "warning" | "danger";

export interface BannerProps {
  tone?: BannerTone;
  title?: ReactNode;
  body?: ReactNode;
  /** One way out: a Button (size sm) or a TextLink. */
  action?: ReactNode;
  /** Shows a close button; called when it is pressed. */
  onDismiss?: () => void;
  /** Accessible name of the close button. */
  dismissLabel?: string;
  /**
   * Page banner: edge to edge at the top of a page, square corners, a rule line under it, the content on the page
   * frame.
   */
  fullWidth?: boolean;
  /**
   * Closable with memory: shows the close button, and once closed a banner with this key does not render again
   * (localStorage `th:banner:<key>`; see `bannerDismissals`). `onDismiss` still runs.
   */
  dismissKey?: string;
  /** Layout only. */
  className?: string;
}

const STORAGE_PREFIX = "th:banner:";
const listeners = new Set<() => void>();
const memory = new Set<string>();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // blocked storage (private mode, sandboxed frame): remember for this page only
  }
}

/**
 * The remembered dismissals of `<Banner dismissKey>`: `has(key)`, `add(key)` (what the close button does),
 * `delete(key)` (show it again). Flutter: `ThBanner.dismissals`.
 */
export const bannerDismissals = {
  has(key: string): boolean {
    if (memory.has(key)) return true;
    try {
      return storage()?.getItem(STORAGE_PREFIX + key) === "1";
    } catch {
      return false;
    }
  },
  add(key: string): void {
    memory.add(key);
    try {
      storage()?.setItem(STORAGE_PREFIX + key, "1");
    } catch {
      // quota or blocked: the in-memory copy still hides it on this page
    }
    for (const l of listeners) l();
  },
  delete(key: string): void {
    memory.delete(key);
    try {
      storage()?.removeItem(STORAGE_PREFIX + key);
    } catch {
      // nothing stored
    }
    for (const l of listeners) l();
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith(STORAGE_PREFIX)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function useDismissed(key: string | undefined): boolean {
  return useSyncExternalStore(
    subscribe,
    () => key !== undefined && bannerDismissals.has(key),
    () => false,
  );
}

const tones: Record<BannerTone, { box: string; icon: string; glyph: typeof InfoIcon }> = {
  info: { box: "bg-accent-soft", icon: "text-accent", glyph: InfoIcon },
  success: { box: "bg-success-soft", icon: "text-success", glyph: CircleCheckIcon },
  warning: { box: "bg-warning-soft", icon: "text-warning", glyph: TriangleAlertIcon },
  danger: { box: "bg-danger-soft", icon: "text-danger", glyph: CircleAlertIcon },
};

/**
 * An inline message in the page flow (not floating): icon, title, body, one action, optional dismiss. Warning and
 * danger are announced assertively (`role="alert"`), info and success politely. Spec: docs/components/banner.md.
 */
export function Banner({
  tone = "info",
  title,
  body,
  action,
  onDismiss,
  dismissLabel,
  fullWidth = false,
  dismissKey,
  className,
}: BannerProps) {
  const strings = useStrings();
  const dismissed = useDismissed(dismissKey);
  dismissLabel ??= strings.close;
  if (dismissed) return null;
  const t = tones[tone];
  const Glyph = t.glyph;
  const dismiss =
    onDismiss || dismissKey !== undefined
      ? () => {
          if (dismissKey !== undefined) bannerDismissals.add(dismissKey);
          onDismiss?.();
        }
      : undefined;
  const content = (
    <>
      <Glyph aria-hidden className={cn("mt-0.5 size-icon shrink-0", t.icon)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="text-label text-ink">{title}</p>}
        {body && <div className="text-small text-ink-soft">{body}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>
      {dismiss && (
        <IconButton
          icon={<CloseIcon />}
          label={dismissLabel}
          size="sm"
          onClick={dismiss}
          className="-my-2 -me-2 text-ink-soft hover:bg-paper-card/60"
        />
      )}
    </>
  );
  const role = tone === "warning" || tone === "danger" ? "alert" : "status";
  if (fullWidth) {
    return (
      <div role={role} className={cn("w-full border-b border-rule", t.box, className)}>
        <div className={cn(frameClass("page"), "flex items-start gap-3 py-3")}>{content}</div>
      </div>
    );
  }
  return (
    <div role={role} className={cn("flex min-w-0 items-start gap-3 rounded-lg p-4", t.box, className)}>
      {content}
    </div>
  );
}
