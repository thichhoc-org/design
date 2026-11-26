"use client";

import { useEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";

import { cn } from "./cn.js";

export interface AffixProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  children: ReactNode;
  /** Stick to the top edge, this many px below it (under a fixed header, say). Default 0. Ignored with `bottom`. */
  top?: number;
  /** Stick to the bottom edge instead, this many px above it: a save bar at the end of a long form. */
  bottom?: number;
  /** Called with `true` when the content starts sticking and `false` when it lets go (to add a shadow, say). */
  onAffixChange?: (affixed: boolean) => void;
}

/**
 * Keeps its content in view while the page scrolls past it, inside its parent: CSS `position: sticky` plus a
 * `data-affixed` attribute (and `onAffixChange`) while it is stuck. Web only; Flutter uses a pinned sliver. Spec:
 * docs/components/affix.md.
 */
export function Affix({ children, top, bottom, onAffixChange, className, style, ...rest }: AffixProps) {
  const sentinel = useRef<HTMLSpanElement>(null);
  const [affixed, setAffixed] = useState(false);
  const atBottom = bottom !== undefined;
  const offset = (atBottom ? bottom : top) ?? 0;
  const onChange = useRef(onAffixChange);
  onChange.current = onAffixChange;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // The sentinel sits just before (top) or after (bottom) the content: once it leaves the viewport past the
    // offset, the content is stuck.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const root = entry.rootBounds;
        const gone = !entry.isIntersecting && root !== null &&
          (atBottom ? entry.boundingClientRect.top >= root.bottom : entry.boundingClientRect.bottom <= root.top);
        setAffixed((was) => {
          if (was !== gone) onChange.current?.(gone);
          return gone;
        });
      },
      { rootMargin: atBottom ? `0px 0px ${-offset - 1}px 0px` : `${-offset - 1}px 0px 0px 0px`, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [atBottom, offset]);

  // 1 px tall for the observer, cancelled by a negative margin so it takes no room.
  const sentinelEl = <span ref={sentinel} aria-hidden className={cn("block h-px", atBottom ? "-mt-px" : "-mb-px")} />;
  return (
    <>
      {!atBottom && sentinelEl}
      <div
        {...rest}
        data-affixed={affixed || undefined}
        style={{ ...style, ...(atBottom ? { bottom: offset } : { top: offset }) } as CSSProperties}
        className={cn("sticky z-10", className)}
      >
        {children}
      </div>
      {atBottom && sentinelEl}
    </>
  );
}
