"use client";

import { tokens } from "@thichhoc-org/tokens";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "./cn.js";
import { focusRing } from "./classes.js";
import { useControllable } from "./controllable.js";
import { IconButton } from "./icon-button.js";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "./icons.js";
import { useReducedMotion } from "./motion.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** The contract's autoplay interval, 5 s (Flutter `ThCarousel.defaultInterval`). */
export const CAROUSEL_INTERVAL = 5000;

export interface CarouselProps {
  /** One child per slide. */
  children: ReactNode;
  /** Names the carousel region. Defaults to the locale's "Trình chiếu". */
  label?: string;
  /** Height of the track as width / height; without it the slides set the height. */
  aspectRatio?: number;
  /** Advance every `interval`. Pauses on hover, focus and the pause button; never starts on its own under reduced motion. */
  autoplay?: boolean;
  /** ms between slides while autoplaying (5000). */
  interval?: number;
  /** Next on the last slide goes to the first. Defaults to `autoplay`. */
  loop?: boolean;
  dots?: boolean;
  arrows?: boolean;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Layout only. */
  className?: string;
}

/**
 * Slides shown one at a time, swiped with the browser's own scroll snapping. Spec: docs/components/carousel.md.
 */
export function Carousel({
  children,
  label,
  aspectRatio,
  autoplay = false,
  interval = CAROUSEL_INTERVAL,
  loop = autoplay,
  dots = true,
  arrows = true,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  className,
}: CarouselProps) {
  const t = useStrings();
  const reduced = useReducedMotion();
  const slides = Children.toArray(children);
  const count = slides.length;
  const [current, setCurrent] = useControllable(indexProp, defaultIndex, onIndexChange);
  const index = Math.min(Math.max(current, 0), Math.max(count - 1, 0));
  const track = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [playing, setPlaying] = useState(autoplay);
  const live = autoplay && playing && !reduced && !hovered && !focused;

  // Reduced motion stops autoplay; the person may still start it with the play button.
  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  const go = (i: number) => {
    if (count === 0) return;
    const next = loop ? (i + count) % count : Math.min(Math.max(i, 0), count - 1);
    if (next !== index) setCurrent(next);
  };

  // Index → scroll position (arrows, dots, keys, autoplay, a controlled index).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const left = index * el.clientWidth;
    if (Math.abs(el.scrollLeft - left) > 1) el.scrollTo?.({ left, behavior: reduced ? "auto" : "smooth" });
  }, [index, reduced]);

  // Scroll position → index, once a swipe settles.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      if (!el.clientWidth) return;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      if (i !== index && i >= 0 && i < count) setCurrent(i);
    };
    const onScroll = () => {
      clearTimeout(timer);
      // Browsers without `scrollend`: settle once scrolling has been quiet for a moment.
      timer = setTimeout(settle, tokens.motion["duration-slow"]);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", settle);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", settle);
    };
  }, [index, count, setCurrent]);

  useEffect(() => {
    if (!live || count < 2 || (!loop && index === count - 1)) return;
    const timer = setTimeout(() => go(index + 1), interval);
    return () => clearTimeout(timer);
  });

  const canBack = loop || index > 0;
  const canNext = loop || index < count - 1;

  return (
    <section
      aria-roledescription={t.carousel}
      aria-label={label ?? t.carousel}
      className={cn("flex flex-col gap-1", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        go(to);
      }}
    >
      <div className="relative">
        <div
          ref={track}
          aria-live={live ? "off" : "polite"}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={aspectRatio ? { aspectRatio } : undefined}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription={t.slide}
              aria-label={formatString(t.slidePosition, { index: i + 1, total: count })}
              inert={i !== index}
              className="w-full shrink-0 snap-start snap-always overflow-hidden [&>img]:size-full [&>img]:object-cover"
            >
              {slide}
            </div>
          ))}
        </div>
        {arrows && count > 1 && (
          <>
            {canBack && (
              <IconButton
                className="absolute top-1/2 left-2 -translate-y-1/2"
                variant="secondary"
                size="sm"
                icon={<ChevronLeftIcon />}
                label={t.previousSlide}
                onClick={() => go(index - 1)}
              />
            )}
            {canNext && (
              <IconButton
                className="absolute top-1/2 right-2 -translate-y-1/2"
                variant="secondary"
                size="sm"
                icon={<ChevronRightIcon />}
                label={t.nextSlide}
                onClick={() => go(index + 1)}
              />
            )}
          </>
        )}
      </div>
      {(dots || autoplay) && count > 1 && (
        <div className="flex items-center justify-center">
          {autoplay && (
            <IconButton
              size="sm"
              icon={playing ? <PauseIcon /> : <PlayIcon />}
              label={playing ? t.pauseAutoplay : t.playAutoplay}
              onClick={() => setPlaying(!playing)}
            />
          )}
          {dots &&
            slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={formatString(t.goToSlide, { index: i + 1 })}
                aria-current={i === index ? "true" : undefined}
                onClick={() => go(i)}
                className={cn("group grid size-hit cursor-pointer place-items-center rounded-pill", focusRing)}
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-2 rounded-pill transition-[width,background-color] duration-(--duration-fast) ease-standard",
                    i === index ? "w-6 bg-accent" : "w-2 bg-rule-strong group-hover:bg-ink-soft",
                  )}
                />
              </button>
            ))}
        </div>
      )}
    </section>
  );
}
