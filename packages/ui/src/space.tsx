"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "./cn.js";
import { gapClass, type Gap } from "./frame.js";

/** `horizontal`: controls in a row (the default). `vertical`: one under another, each as wide as the widest. */
export type SpaceDirection = "horizontal" | "vertical";

/** Cross-axis alignment of the controls. */
export type SpaceAlign = "start" | "center" | "end" | "baseline";

interface SpaceOwnProps {
  children: ReactNode;
  direction?: SpaceDirection;
  /** Space between the controls. Ignored when `compact`. */
  gap?: Gap;
  /**
   * Horizontal default `center`; `end` in a compact group, so a labelled field and its button share their bottom
   * edge. Vertical default: every control as wide as the widest.
   */
  align?: SpaceAlign;
  /** Wrap onto new lines when the row is full (horizontal, not compact). */
  wrap?: boolean;
  /**
   * Join the controls into one group: no gap, shared borders, only the outer corners rounded (a button group, an
   * input with its button). Renders `role="group"`.
   */
  compact?: boolean;
  /** Accessible name of a compact group ("Căn lề", "Tìm kiếm"). */
  label?: string;
  /** Layout only. */
  className?: string;
}

export type SpaceProps = SpaceOwnProps & Omit<ComponentPropsWithRef<"div">, keyof SpaceOwnProps>;

const alignClass: Record<SpaceAlign, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  baseline: "items-baseline",
};

/*
 * Joining. Each direct child is a control that draws its own border (Button, IconButton, a plain input), or holds
 * one marked `data-th-join` (TextField's frame). Inner corners go square, neighbours overlap by the 1 px border so
 * two borders never sit side by side, and the hovered / focused one rises so its border and focus ring are whole.
 */
const joinHorizontal = cn(
  "[&>*:not(:first-child)]:-ms-px",
  "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none",
  "[&>*:not(:first-child)_[data-th-join]]:rounded-s-none [&>*:not(:last-child)_[data-th-join]]:rounded-e-none",
);

const joinVertical = cn(
  "[&>*:not(:first-child)]:-mt-px",
  "[&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none",
  "[&>*:not(:first-child)_[data-th-join]]:rounded-t-none [&>*:not(:last-child)_[data-th-join]]:rounded-b-none",
);

const joinRaise = "[&>*:hover]:z-10 [&>*:focus-visible]:z-20 [&>*:focus-within]:z-20";

/** Inline spacing of controls, or a compact group that joins them. Spec: docs/components/space.md. */
export function Space({
  children,
  direction = "horizontal",
  gap = "sm",
  align,
  wrap = true,
  compact = false,
  label,
  className,
  ...rest
}: SpaceProps) {
  const vertical = direction === "vertical";
  return (
    <div
      role={compact ? "group" : undefined}
      aria-label={label}
      {...rest}
      className={cn(
        "max-w-full min-w-0",
        "inline-flex",
        vertical && "flex-col",
        // vertical: every control as wide as the widest, unless aligned
        align ? alignClass[align] : vertical ? "items-stretch" : compact ? "items-end" : "items-center",
        compact
          ? cn("gap-0", vertical ? joinVertical : joinHorizontal, joinRaise)
          : cn(gapClass[gap], !vertical && wrap && "flex-wrap"),
        className,
      )}
    >
      {children}
    </div>
  );
}
