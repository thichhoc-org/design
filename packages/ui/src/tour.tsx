"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import { useControllable } from "./controllable.js";
import { baseSide, POPUP_COLLISION_PADDING, POPUP_OFFSET, popupSurfaceClass, type PopupSide } from "./popup.js";
import { scrollBehavior } from "./scroll.js";
import { formatString } from "./strings.js";
import { useStrings, useTheme } from "./theme-provider.js";

/** What a step points at: a ref, a function returning the element, or a CSS selector. */
export type TourTarget = RefObject<Element | null> | (() => Element | null) | string;

export interface TourStep {
  /** Leave out for a centred card (a welcome, a last word). */
  target?: TourTarget;
  title: ReactNode;
  body?: ReactNode;
  /** Where the card sits; below the target by default. */
  side?: PopupSide;
}

export interface TourProps {
  steps: TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  /** `false` on Esc, "Bỏ qua" and "Xong". */
  onOpenChange?: (open: boolean) => void;
  current?: number;
  defaultCurrent?: number;
  onCurrentChange?: (index: number) => void;
  /** "Xong" on the last step. */
  onFinish?: () => void;
  /** Esc or "Bỏ qua". */
  onSkip?: () => void;
  /** Dim the page around the target (default). `false`: the card alone. */
  spotlight?: boolean;
  skipLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  finishLabel?: string;
}

/** Room between the target and the spotlight's edge: 2 units. */
const SPOTLIGHT_PAD = 8;

function resolve(target: TourTarget | undefined): Element | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") return document.querySelector(target);
  if (typeof target === "function") return target();
  return target.current;
}

/** The target's box, kept current while the page scrolls or resizes. */
function useRect(el: Element | null): DOMRect | null {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!el) {
      setRect(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRect(el.getBoundingClientRect()));
    };
    setRect(el.getBoundingClientRect());
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [el]);
  return rect;
}

/** The viewport's centre, for a step without a target. */
const centre = {
  getBoundingClientRect: () => new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 0, 0),
};

/**
 * A guided walk through a screen: a spotlight on one control at a time and a card that explains it. Always
 * skippable. Spec: docs/components/tour.md.
 */
export function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  current: currentProp,
  defaultCurrent = 0,
  onCurrentChange,
  onFinish,
  onSkip,
  spotlight = true,
  skipLabel,
  previousLabel,
  nextLabel,
  finishLabel,
}: TourProps) {
  const t = useStrings();
  const { reducedMotion } = useTheme();
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [current, setCurrent] = useControllable(currentProp, defaultCurrent, onCurrentChange);
  const index = Math.min(Math.max(current, 0), Math.max(steps.length - 1, 0));
  const step = steps[index];
  const last = index === steps.length - 1;
  const primaryRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  const [target, setTarget] = useState<Element | null>(null);
  // `steps` is often an inline array: read the step through a ref, and scroll only when the step itself changes.
  const stepRef = useRef(step);
  stepRef.current = step;
  useLayoutEffect(() => {
    const s = stepRef.current;
    if (!open || !s) return setTarget(null);
    const el = resolve(s.target);
    setTarget(el);
    el?.scrollIntoView?.({ block: "center", inline: "nearest", behavior: scrollBehavior(reducedMotion) });
  }, [open, index, reducedMotion]);
  const rect = useRect(target);

  useEffect(() => {
    if (open && typeof document !== "undefined") returnTo.current = document.activeElement as HTMLElement | null;
  }, [open]);

  if (!step) return null;

  const skip = () => {
    onSkip?.();
    setOpen(false);
  };
  const next = () => {
    if (last) {
      onFinish?.();
      setOpen(false);
    } else setCurrent(index + 1);
  };
  const back = () => index > 0 && setCurrent(index - 1);
  const progress = formatString(t.tourProgress, { current: index + 1, total: steps.length });

  return (
    <BasePopover.Root
      open={open}
      modal
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) return setOpen(true);
        // A stray tap on the page must not end the tour: only Esc and "Bỏ qua" do.
        if (details.reason === "outside-press" || details.reason === "focus-out") {
          details.cancel();
          return;
        }
        skip();
      }}
    >
      <BasePopover.Portal>
        {spotlight && (
          <div
            aria-hidden
            data-th-tour-spotlight=""
            className={cn(
              "fixed z-50 rounded-md transition-[left,top,width,height] duration-(--duration-base) ease-standard",
              !rect && "inset-0",
            )}
            style={{
              boxShadow: "0 0 0 100vmax color-mix(in srgb, var(--scrim) 45%, transparent)",
              ...(rect && {
                left: rect.left - SPOTLIGHT_PAD,
                top: rect.top - SPOTLIGHT_PAD,
                width: rect.width + 2 * SPOTLIGHT_PAD,
                height: rect.height + 2 * SPOTLIGHT_PAD,
              }),
            }}
          />
        )}
        <BasePopover.Positioner
          anchor={target ?? centre}
          side={baseSide[target ? (step.side ?? "bottom") : "bottom"]}
          sideOffset={target ? POPUP_OFFSET + (spotlight ? SPOTLIGHT_PAD : 0) : ({ positioner }) => -positioner.height / 2}
          collisionPadding={POPUP_COLLISION_PADDING}
          className="z-50"
        >
          <BasePopover.Popup
            initialFocus={primaryRef}
            finalFocus={returnTo}
            className={popupSurfaceClass}
            onKeyDown={(e) => {
              if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
              if (e.key === "ArrowRight") {
                e.preventDefault();
                next();
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                back();
              }
            }}
          >
            <div className="flex flex-col gap-1">
              <BasePopover.Title className="text-label text-ink">{step.title}</BasePopover.Title>
              <BasePopover.Description render={<div />} className="text-small text-ink-soft">
                {step.body}
                <span className="sr-only"> {progress}</span>
              </BasePopover.Description>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span aria-hidden className="mr-auto text-caption text-ink-soft">
                {progress}
              </span>
              <BasePopover.Close
                render={
                  <Button size="sm" variant="ghost">
                    {skipLabel ?? t.tourSkip}
                  </Button>
                }
              />
              {index > 0 && (
                <Button size="sm" variant="secondary" onClick={back}>
                  {previousLabel ?? t.tourPrevious}
                </Button>
              )}
              <Button ref={primaryRef} size="sm" onClick={next}>
                {last ? (finishLabel ?? t.tourFinish) : (nextLabel ?? t.tourNext)}
              </Button>
            </div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
