"use client";

import {
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

/** `horizontal`: panes side by side, a vertical bar between them. `vertical`: panes stacked, a horizontal bar. */
export type SplitterOrientation = "horizontal" | "vertical";

interface SplitterOwnProps {
  /** The first pane (left, or top). */
  start: ReactNode;
  /** The second pane (right, or bottom). */
  end: ReactNode;
  orientation?: SplitterOrientation;
  /** Size of the start pane, in % of the splitter (controlled). */
  size?: number;
  /** Initial size of the start pane in % (uncontrolled). */
  defaultSize?: number;
  /** Called with the new size in % while dragging and on every key press. */
  onSizeChange?: (size: number) => void;
  /** Smallest start pane, in %. */
  min?: number;
  /** Largest start pane, in %. */
  max?: number;
  /** % moved by one arrow key press. */
  step?: number;
  /** Accessible name of the bar. */
  label?: string;
  /** Layout only. Give the splitter a height (vertical) or let its container size it. */
  className?: string;
}

export type SplitterProps = SplitterOwnProps & Omit<ComponentPropsWithRef<"div">, keyof SplitterOwnProps | "children">;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 10) / 10;

/**
 * Two resizable panes (editor + preview). Drag the bar, or focus it and use the arrow keys, Home and End. The bar is
 * an ARIA window splitter: `role="separator"` with its value in %. Spec: docs/components/splitter.md.
 */
export function Splitter({
  start,
  end,
  orientation = "horizontal",
  size,
  defaultSize = 50,
  onSizeChange,
  min = 10,
  max = 90,
  step = 5,
  label = "Đổi kích thước khung",
  className,
  style,
  ...rest
}: SplitterProps) {
  const horizontal = orientation === "horizontal";
  const [inner, setInner] = useState(() => clamp(defaultSize, min, max));
  const value = clamp(size ?? inner, min, max);
  const root = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const startId = useId();

  const set = useCallback(
    (next: number) => {
      const v = round(clamp(next, min, max));
      if (size === undefined) setInner(v);
      onSizeChange?.(v);
    },
    [size, min, max, onSizeChange],
  );

  const fromPointer = (e: PointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const along = horizontal ? e.clientX - box.left : e.clientY - box.top;
    const length = horizontal ? box.width : box.height;
    if (length > 0) set((along / length) * 100);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const rtl = horizontal && getComputedStyle(e.currentTarget).direction === "rtl";
    const back = horizontal ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    const forward = horizontal ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    let next: number | undefined;
    if (e.key === back) next = value - step;
    else if (e.key === forward) next = value + step;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };

  return (
    <div
      {...rest}
      ref={root}
      data-orientation={orientation}
      className={cn("grid min-h-0 min-w-0", dragging && "select-none", className)}
      style={{
        [horizontal ? "gridTemplateColumns" : "gridTemplateRows"]: `minmax(0, ${value}fr) auto minmax(0, ${100 - value}fr)`,
        ...style,
      }}
    >
      <div id={startId} className="min-h-0 min-w-0 overflow-auto">
        {start}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-controls={startId}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (dragging) fromPointer(e);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className={cn(
          "group relative grid touch-none place-items-center rounded-sm",
          horizontal ? "w-3 cursor-col-resize" : "h-3 cursor-row-resize",
          // the hit area, over the panes' edges: 44 across on touch (12 drawn + 16 each side); 20 with a mouse, so a
          // pane's scrollbar beside the bar stays reachable
          "after:absolute",
          horizontal
            ? "after:inset-y-0 after:-inset-x-1 pointer-coarse:after:-inset-x-4"
            : "after:inset-x-0 after:-inset-y-1 pointer-coarse:after:-inset-y-4",
          focusRing,
        )}
      >
        {/* the rule, and a grip that shows where to take hold */}
        <span
          aria-hidden
          className={cn(
            "absolute bg-rule",
            transitionColors,
            "group-hover:bg-rule-strong",
            dragging && "bg-accent group-hover:bg-accent",
            horizontal ? "inset-y-0 left-1/2 w-px" : "inset-x-0 top-1/2 h-px",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "relative rounded-pill border border-rule-strong bg-paper-card",
            transitionColors,
            dragging && "border-accent",
            horizontal ? "h-6 w-1.5" : "h-1.5 w-6",
          )}
        />
      </div>
      <div className="min-h-0 min-w-0 overflow-auto">{end}</div>
    </div>
  );
}
