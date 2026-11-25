"use client";

import { cn } from "./cn.js";
import { useStrings } from "./theme-provider.js";

/** `line`: one line of text. `block`: an image or card. `circle`: an avatar. */
export type SkeletonShape = "line" | "block" | "circle";

/** (#35) Whole loading layouts: `avatar` (circle + lines), `card` (block + lines), `table` (header + rows). */
export type SkeletonPreset = "avatar" | "card" | "table";

export interface SkeletonProps {
  shape?: SkeletonShape;
  /** A whole loading layout; `shape` is ignored. The preset is its own `status` region. */
  preset?: SkeletonPreset;
  /** Text lines of `avatar` (default 2) and `card` (default 3); the last is 60 % wide. */
  lines?: number;
  /** `table`: body rows (default 5). */
  rows?: number;
  /** `table`: columns (default 4). */
  columns?: number;
  /** Preset only: names the loading region. Defaults to the locale's "Đang tải". */
  label?: string;
  /**
   * Size it with layout classes (`w-1/2`, `h-32`, `size-14`). Defaults: line = 1em tall, block = h-24, circle = 40;
   * line and block fill the width of a block or column parent.
   */
  className?: string;
}

// Default sizes, dropped when the caller sizes the skeleton itself (there is no class merging to settle a clash).
const shapes: Record<SkeletonShape, { base: string; width?: string; height?: string }> = {
  line: { base: "rounded-sm", height: "h-[1em]" },
  block: { base: "rounded-lg", height: "h-24" },
  circle: { base: "rounded-pill", width: "w-10", height: "h-10" },
};

const sets = (className: string | undefined, axis: "w" | "h") =>
  className !== undefined && new RegExp(`(^|\\s)(${axis}|size)-`).test(className);

/**
 * A placeholder with a slow shimmer, shaped like the content about to load. Decorative: put `aria-busy` and a label
 * on the region that is loading. Spec: docs/components/skeleton.md.
 */
export function Skeleton({ shape = "line", preset, lines, rows = 5, columns = 4, label, className }: SkeletonProps) {
  const t = useStrings();
  if (preset) {
    const text = (n: number) => (
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {Array.from({ length: n }, (_, i) => (
          <Skeleton key={i} className={i === n - 1 && n > 1 ? "w-3/5" : undefined} />
        ))}
      </div>
    );
    return (
      <div role="status" aria-busy="true" aria-label={label ?? t.loading} className={cn("w-full", className)}>
        {preset === "avatar" && (
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" />
            {text(lines ?? 2)}
          </div>
        )}
        {preset === "card" && (
          <div className="flex flex-col gap-4 rounded-lg border border-rule bg-paper-card p-4">
            <Skeleton shape="block" />
            {text(lines ?? 3)}
          </div>
        )}
        {preset === "table" && (
          <div className="flex flex-col">
            {Array.from({ length: rows + 1 }, (_, r) => (
              <div key={r} className={cn("flex gap-4 py-3", r > 0 && "border-t border-rule")}>
                {Array.from({ length: columns }, (_, c) => (
                  <div key={c} className="flex-1">
                    <Skeleton className={cn(r === 0 ? "w-1/2" : (r + c) % 3 === 0 ? "w-3/5" : "w-4/5")} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "block shrink-0 bg-paper-shade bg-size-[200%_100%]",
        "bg-[linear-gradient(90deg,var(--paper-shade)_25%,var(--rule)_50%,var(--paper-shade)_75%)] animate-th-shimmer",
        shapes[shape].base,
        !sets(className, "w") && shapes[shape].width,
        !sets(className, "h") && shapes[shape].height,
        className,
      )}
    />
  );
}
