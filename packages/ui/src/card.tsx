"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

export type CardPadding = "md" | "lg";

/** `card`: raised paper-card with a rule border (+ elev-1 in light). `shade`: a tinted well one step from the page. */
export type CardTone = "card" | "shade";

interface CardOwnProps {
  children: ReactNode;
  padding?: CardPadding;
  tone?: CardTone;
  /**
   * The whole card is one pressable target: a `<button>` (with `onClick`) or an `<a>` (with `href`). Put no other
   * interactive element inside an interactive card.
   */
  interactive?: boolean;
  /** Makes the card a link (implies `interactive`). */
  href?: string;
  /** Replace the rendered element, e.g. `render={<Link href="/khoa-hoc/toan" />}` (implies `interactive`). */
  render?: ReactElement;
  /** Layout only. */
  className?: string;
}

export type CardProps = CardOwnProps & Omit<ComponentPropsWithRef<"div">, keyof CardOwnProps>;

const paddings: Record<CardPadding, string> = { md: "p-4", lg: "p-6" };

const tones: Record<CardTone, string> = {
  card: "border-rule bg-paper-card shadow-1",
  shade: "border-transparent bg-paper-shade",
};

/** A surface that groups related content. Spec: docs/components/card.md. */
export function Card({
  children,
  padding = "md",
  tone = "card",
  interactive = false,
  href,
  render,
  className,
  ...rest
}: CardProps) {
  const pressable = interactive || href !== undefined || render !== undefined;
  const tag = href !== undefined ? "a" : pressable ? "button" : "div";
  return useRender({
    defaultTagName: tag,
    render,
    props: mergeProps<"div">(
      {
        className: cn(
          "block min-w-0 rounded-lg border text-left text-ink",
          paddings[padding],
          tones[tone],
          pressable && cn("w-full cursor-pointer no-underline", transitionColors, focusRing, "hover:border-rule-strong hover:shadow-2 active:shadow-1"),
          pressable && tone === "shade" && "hover:bg-accent-soft",
          className,
        ),
        children,
      },
      tag === "button" ? ({ type: "button" } as object) : {},
      href === undefined ? {} : ({ href } as object),
      rest,
    ),
  });
}
