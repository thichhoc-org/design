import { cn } from "./cn.js";

/** `line`: one line of text. `block`: an image or card. `circle`: an avatar. */
export type SkeletonShape = "line" | "block" | "circle";

export interface SkeletonProps {
  shape?: SkeletonShape;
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
export function Skeleton({ shape = "line", className }: SkeletonProps) {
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
