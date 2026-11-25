import type { ReactNode } from "react";

import { cn } from "./cn.js";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

/** `soft`: tinted background, coloured text (default). `solid`: filled, for counts and states that must stand out. */
export type BadgeEmphasis = "soft" | "solid";

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  emphasis?: BadgeEmphasis;
  /** A small icon before the text. */
  icon?: ReactNode;
  /** Layout only. */
  className?: string;
}

// Every text/background pair here is in tokens.json `contrast.pairs` (AA in both schemes).
const tones: Record<BadgeEmphasis, Record<BadgeTone, string>> = {
  soft: {
    neutral: "bg-paper-shade text-ink-soft",
    accent: "bg-accent-soft text-accent",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  },
  solid: {
    neutral: "bg-ink text-paper",
    accent: "bg-accent text-on-accent",
    success: "bg-success text-on-accent",
    warning: "bg-warning text-on-accent",
    danger: "bg-danger text-on-accent",
  },
};

/** A short status label: caption type, radius sm. Not interactive. Spec: docs/components/badge.md. */
export function Badge({ children, tone = "neutral", emphasis = "soft", icon, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit max-w-full shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 align-middle text-caption whitespace-nowrap",
        "[&_svg]:size-[1.1em] [&_svg]:shrink-0",
        tones[emphasis][tone],
        className,
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}
