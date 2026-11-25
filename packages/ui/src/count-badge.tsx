import type { ReactNode } from "react";

import { cn } from "./cn.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** Solid colours only: a count must stand out from the anchor. */
export type CountBadgeTone = "danger" | "accent" | "neutral";

/** `rect`: centred on the anchor's top-end corner. `circle`: pulled in onto a round anchor's outline (avatars). */
export type CountBadgeOverlap = "rect" | "circle";

export interface CountBadgeProps {
  count?: number;
  /** Above it the pill shows `{max}+`. */
  max?: number;
  /** A dot instead of the number. */
  dot?: boolean;
  /** Keep a `0` pill. */
  showZero?: boolean;
  tone?: CountBadgeTone;
  overlap?: CountBadgeOverlap;
  /** What a screen reader hears ("3 thông báo mới"). Default: strings `badgeCount` / `badgeDot`. */
  label?: string;
  /** The anchor: an icon, an avatar, an IconButton. Without it the badge sits inline. */
  children?: ReactNode;
  /** Layout only. */
  className?: string;
}

const tones: Record<CountBadgeTone, string> = {
  danger: "bg-danger text-on-accent",
  accent: "bg-accent text-on-accent",
  neutral: "bg-ink text-paper",
};

const overlaps: Record<CountBadgeOverlap, string> = {
  rect: "absolute end-0 top-0 translate-x-1/2 -translate-y-1/2 rtl:-translate-x-1/2",
  // a round anchor's outline crosses the corner's diagonal 14.6 % in from each edge (1 − cos 45°)
  circle: "absolute end-[14.6%] top-[14.6%] translate-x-1/2 -translate-y-1/2 rtl:-translate-x-1/2",
};

/** The text a count pill shows: `99+` above `max`. */
export function countText(count: number, max = 99): string {
  return count > max ? `${max}+` : String(count);
}

/**
 * A number or a dot pinned to an icon, an avatar or a button: unread messages, new items. The pill is decorative;
 * `label` is read after the anchor. Spec: docs/components/count-badge.md.
 */
export function CountBadge({
  count,
  max = 99,
  dot = false,
  showZero = false,
  tone = "danger",
  overlap = "rect",
  label,
  children,
  className,
}: CountBadgeProps) {
  const t = useStrings();
  const shown = dot ? count === undefined || count > 0 || showZero : count !== undefined && (count > 0 || showZero);
  const text = count === undefined ? "" : countText(count, max);
  const spoken = label ?? (dot ? t.badgeDot : formatString(t.badgeCount, { count: text }));
  const indicator = shown && (
    <span
      aria-hidden
      data-count-badge=""
      className={cn(
        "pointer-events-none rounded-pill ring-2 ring-paper",
        dot
          ? "inline-block size-2.5"
          : "inline-grid h-icon min-w-icon place-items-center px-1 text-caption leading-none tabular-nums",
        tones[tone],
        children !== undefined && overlaps[overlap],
      )}
    >
      {dot ? null : text}
    </span>
  );
  if (children === undefined) {
    return shown ? (
      <span className={cn("inline-flex align-middle", className)}>
        {indicator}
        <span className="sr-only">{spoken}</span>
      </span>
    ) : null;
  }
  return (
    <span className={cn("relative inline-flex shrink-0 align-middle", className)}>
      {children}
      {indicator}
      {shown && <span className="sr-only">{spoken}</span>}
    </span>
  );
}
