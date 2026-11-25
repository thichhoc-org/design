"use client";

import type { ReactNode } from "react";

import { cn } from "./cn.js";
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
  /** Layout only. */
  className?: string;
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
  className,
}: BannerProps) {
  const strings = useStrings();
  dismissLabel ??= strings.close;
  const t = tones[tone];
  const Glyph = t.glyph;
  return (
    <div
      role={tone === "warning" || tone === "danger" ? "alert" : "status"}
      className={cn("flex min-w-0 items-start gap-3 rounded-lg p-4", t.box, className)}
    >
      <Glyph aria-hidden className={cn("mt-0.5 size-icon shrink-0", t.icon)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="text-label text-ink">{title}</p>}
        {body && <div className="text-small text-ink-soft">{body}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>
      {onDismiss && (
        <IconButton
          icon={<CloseIcon />}
          label={dismissLabel}
          size="sm"
          onClick={onDismiss}
          className="-my-2 -mr-2 text-ink-soft hover:bg-paper-card/60"
        />
      )}
    </div>
  );
}
