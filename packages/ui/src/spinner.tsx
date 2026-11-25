"use client";

import { useEffect, useState, type ReactNode } from "react";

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
  /**
   * (#35) Overlay mode: the content stays laid out; while `spinning`, a paper veil covers it with a spinner in the
   * centre, and the content is aria-busy and inert.
   */
  children?: ReactNode;
  /** (#35) Overlay mode: show the veil. */
  spinning?: boolean;
  /** (#35) Show only if still spinning after this many ms — use `duration-slow` (320) so a fast load never flashes. */
  delay?: number;
}

/** True once `on` has held for `delay` ms; false as soon as it drops. */
function useDelayed(on: boolean, delay: number): boolean {
  const [shown, setShown] = useState(on && delay <= 0);
  useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    if (delay <= 0) {
      setShown(true);
      return;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [on, delay]);
  return on && shown;
}

const sizes: Record<SpinnerSize, string> = {
  sm: "size-icon-sm border-2",
  md: "size-icon border-2",
};

/**
 * An indeterminate loading ring in `currentColor`. Under prefers-reduced-motion the motion tokens are 0 ms and the
 * ring rests as a still arc. Spec: docs/components/spinner.md.
 */
export function Spinner({ size = "md", label, className, children, spinning = true, delay = 0 }: SpinnerProps) {
  const t = useStrings();
  const shown = useDelayed(spinning, delay);
  if (label === undefined) label = t.loading;
  if (children !== undefined) {
    return (
      <div className={cn("relative", className)}>
        <div aria-busy={spinning || undefined} inert={shown || undefined}>
          {children}
        </div>
        {shown && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-paper/70 text-accent">
            <Spinner label={label} />
          </div>
        )}
      </div>
    );
  }
  if (!shown) return null;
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
