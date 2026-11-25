"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { focusRingInset, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { ChevronRightIcon } from "./icons.js";

interface ListRowOwnProps {
  title: ReactNode;
  /** Data, not a sentence: an email, a time, a count. */
  subtitle?: ReactNode;
  /** Start slot: an Avatar, an icon, a thumbnail. */
  leading?: ReactNode;
  /** End slot: a Badge, a value, a Switch. */
  trailing?: ReactNode;
  /** (#34) A sentence under the title and subtitle; wraps. */
  description?: ReactNode;
  /** (#34) A row under the text: Tags, Badges, a time. */
  meta?: ReactNode;
  /** Shows a chevron at the end: the row opens another screen. */
  chevron?: boolean;
  /** Makes the row a link. */
  href?: string;
  /** Replace the rendered element, e.g. `render={<Link href="/lop/7a" />}`. */
  render?: ReactElement;
  /** Makes the row a button (React name for the contract's `onPress`). */
  onClick?: ComponentPropsWithRef<"button">["onClick"];
  disabled?: boolean;
  /** Layout only. */
  className?: string;
}

export type ListRowProps = ListRowOwnProps & Omit<ComponentPropsWithRef<"div">, keyof ListRowOwnProps>;

/** One row of a list: same padding, type and spacing in every list. Min height 56. Spec: docs/components/list-row.md. */
export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  description,
  meta,
  chevron = false,
  href,
  render,
  onClick,
  disabled = false,
  className,
  ...rest
}: ListRowProps) {
  const isLink = (href !== undefined || render !== undefined) && !disabled;
  const isButton = !isLink && onClick !== undefined;
  const pressable = isLink || isButton;
  const tag = isLink ? "a" : isButton ? "button" : "div";
  // With a description or meta the row grows; its side slots align to the top instead of the centre.
  const tall = description !== undefined || meta !== undefined;
  return useRender({
    defaultTagName: tag,
    render: isLink ? render : undefined,
    props: mergeProps<"div">(
      {
        className: cn(
          "flex min-h-row w-full min-w-0 gap-3 px-inset text-left text-ink no-underline",
          tall ? "items-start py-3" : "items-center py-2",
          pressable && cn(
            "cursor-pointer hover:bg-paper-shade active:bg-paper-shade",
            focusRingInset,
            transitionColors,
          ),
          disabled && "cursor-not-allowed opacity-45",
          className,
        ),
        children: (
          <>
            {leading && <span className="inline-flex shrink-0 text-ink-soft [&>svg]:size-icon">{leading}</span>}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body font-semibold text-ink">{title}</span>
              {subtitle && <span className="truncate text-small text-ink-faint">{subtitle}</span>}
              {description !== undefined && <span className="mt-0.5 text-small text-ink-soft">{description}</span>}
              {meta !== undefined && <span className="mt-1 flex flex-wrap items-center gap-2 text-caption text-ink-faint">{meta}</span>}
            </span>
            {trailing && <span className="inline-flex shrink-0 items-center text-ink-soft">{trailing}</span>}
            {chevron && <ChevronRightIcon aria-hidden className="size-icon shrink-0 text-ink-faint" />}
          </>
        ),
      },
      isButton ? ({ type: "button", onClick, disabled } as object) : {},
      !isLink && !isButton && disabled ? { "aria-disabled": true } : {},
      isLink && href !== undefined ? ({ href } as object) : {},
      rest,
    ),
  });
}
