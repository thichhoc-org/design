"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { Skeleton } from "./skeleton.js";

export type CardPadding = "md" | "lg";

/** `card`: raised paper-card with a rule border (+ elev-1 in light). `shade`: a tinted well one step from the page. */
export type CardTone = "card" | "shade";

interface CardOwnProps {
  /** The body. Optional once the card has sections (#34). */
  children?: ReactNode;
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
  // Sections (#34). Without any of them the card renders exactly as before.
  /** A heading at the top of the card. */
  title?: ReactNode;
  /** Header end slot: a TextLink, an IconButton, a Badge. */
  extra?: ReactNode;
  /** Media above everything, edge to edge, clipped to the top corners. */
  cover?: ReactNode;
  /** A `Tabs` element under the header; its panels come before `children`. Not on an interactive card. */
  tabs?: ReactNode;
  /** Footer actions, end-aligned under a rule. Not on an interactive card. */
  actions?: ReactNode;
  /** The body becomes three skeleton lines and is marked busy. */
  loading?: boolean;
  /** Level of the title heading. */
  headingLevel?: 2 | 3 | 4;
}

export type CardProps = CardOwnProps & Omit<ComponentPropsWithRef<"div">, keyof CardOwnProps>;

const paddings: Record<CardPadding, string> = { md: "p-4", lg: "p-6" };
const insetX: Record<CardPadding, string> = { md: "px-4", lg: "px-6" };
const insetTop: Record<CardPadding, string> = { md: "pt-4", lg: "pt-6" };
const insetBottom: Record<CardPadding, string> = { md: "pb-4", lg: "pb-6" };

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
  title,
  extra,
  cover,
  tabs,
  actions,
  loading = false,
  headingLevel = 3,
  ...rest
}: CardProps) {
  const pressable = interactive || href !== undefined || render !== undefined;
  const tag = href !== undefined ? "a" : pressable ? "button" : "div";
  const sectioned =
    title !== undefined || extra !== undefined || cover !== undefined || tabs !== undefined || actions !== undefined || loading;
  const Heading = `h${headingLevel}` as const;
  const x = insetX[padding];
  const header = title !== undefined || extra !== undefined;
  // After a header or tabs the body starts 2 units down; otherwise it takes the full inset.
  const bodyClass = cn(x, header || tabs !== undefined ? "pt-2" : insetTop[padding], insetBottom[padding]);
  const hasChildren = children !== undefined && children !== null && children !== false;
  const body = loading ? (
    <div aria-busy className={cn(bodyClass, "flex flex-col gap-2")}>
      <Skeleton />
      <Skeleton />
      <Skeleton className="w-3/5" />
    </div>
  ) : (
    hasChildren && <div className={bodyClass}>{children}</div>
  );
  const content = sectioned ? (
    <>
      {cover !== undefined && <div className="[&>img]:block [&>img]:w-full">{cover}</div>}
      {header && (
        <div className={cn("flex min-w-0 items-center gap-3", x, insetTop[padding], tabs === undefined && !body && insetBottom[padding])}>
          {title !== undefined && <Heading className="min-w-0 flex-1 text-title text-ink">{title}</Heading>}
          {extra !== undefined && <div className="ms-auto flex shrink-0 items-center gap-2">{extra}</div>}
        </div>
      )}
      {tabs !== undefined && <div className={cn(x, "pt-2", !body && insetBottom[padding])}>{tabs}</div>}
      {body}
      {actions !== undefined && (
        <div className={cn("flex flex-wrap items-center justify-end gap-2 border-t border-rule py-3", x)}>{actions}</div>
      )}
    </>
  ) : (
    children
  );
  return useRender({
    defaultTagName: tag,
    render,
    props: mergeProps<"div">(
      {
        className: cn(
          "block min-w-0 rounded-lg border text-left text-ink",
          sectioned ? "overflow-hidden" : paddings[padding],
          tones[tone],
          pressable && cn("w-full cursor-pointer no-underline", transitionColors, focusRing, "hover:border-rule-strong hover:shadow-2 active:shadow-1"),
          pressable && tone === "shade" && "hover:bg-accent-soft",
          className,
        ),
        children: content,
      },
      tag === "button" ? ({ type: "button" } as object) : {},
      href === undefined ? {} : ({ href } as object),
      rest,
    ),
  });
}
