"use client";

import { cn } from "./cn.js";
import { useStrings } from "./theme-provider.js";

export type SpinnerSize = "sm" | "md";

export interface SpinnerProps {
  /** `sm` = icon-sm (inline with small text, inside buttons), `md` = icon. */
  size?: SpinnerSize;
  /**
   * What is loading, read by screen readers. Defaults to the locale's "Đang tải". Pass `null` when the spinner sits inside a
   * control that already announces its busy state (a loading Button).
   */
  label?: string | null;
  className?: string;
}

const sizes: Record<SpinnerSize, string> = {
  sm: "size-icon-sm border-2",
  md: "size-icon border-2",
};

/**
 * An indeterminate loading ring in `currentColor`. Under prefers-reduced-motion the motion tokens are 0 ms and the
 * ring rests as a still arc. Spec: docs/components/spinner.md.
 */
export function Spinner({ size = "md", label, className }: SpinnerProps) {
  const t = useStrings();
  if (label === undefined) label = t.loading;
  const ring = (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 animate-th-spin rounded-pill border-current border-r-transparent border-b-transparent",
        sizes[size],
        label === null && className,
      )}
    />
  );
  if (label === null) return ring;
  return (
    <span role="status" aria-label={label} className={cn("inline-flex", className)}>
      {ring}
    </span>
  );
}
