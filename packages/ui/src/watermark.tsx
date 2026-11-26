"use client";

import { tokens } from "@thichhoc-org/tokens";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

import { cn } from "./cn.js";
import { useStrings } from "./theme-provider.js";

export interface WatermarkProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What the content is under: an exam preview, a draft. Defaults to the locale's "Bản xem thử". */
  text?: string;
  children?: ReactNode;
  /**
   * Cover the viewport instead of the content box: `position: fixed`, so a printed page or PDF carries the mark on every
   * sheet.
   */
  fixed?: boolean;
}

/** The type the mark is set in: the h3 step of the display face. */
const spec = tokens.text.h3;
/** Tile angle (degrees): diagonal enough to read as a mark, flat enough to read at all. */
const ANGLE = -30;
/** Rough advance of one character of the display face, in ems, to size the tile around the text. */
const ADVANCE = 0.6;

/**
 * Repeats a short text diagonally over its content: "Bản xem thử" on exam previews and printed drafts. The mark does not
 * take pointer events and is hidden from screen readers, which hear the text once instead. Spec:
 * docs/components/watermark.md.
 */
export function Watermark({ text, children, fixed = false, className, ...rest }: WatermarkProps) {
  const t = useStrings();
  const label = text ?? t.preview;
  const id = `th-wm-${useId().replace(/[^\w-]/g, "")}`;
  const size = spec.size;
  // One line of text plus as much again of air, both ways.
  const w = Math.ceil(label.length * size * ADVANCE + size * 4);
  const h = Math.ceil(size * spec.lineHeight * 4);
  return (
    <div {...rest} className={cn("relative isolate", className)}>
      <span className="sr-only">{label}</span>
      {children}
      <svg
        aria-hidden
        className={cn(
          "pointer-events-none z-20 size-full font-display text-rule print:[print-color-adjust:exact]",
          fixed ? "fixed inset-0" : "absolute inset-0",
        )}
      >
        <defs>
          <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={`rotate(${ANGLE})`}>
            <text
              x={w / 2}
              y={h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="currentColor"
              fontSize={size}
              fontWeight={spec.weight}
            >
              {label}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
