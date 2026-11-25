"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { cn } from "./cn.js";
import { gapClass, type Gap } from "./frame.js";

/** Cross-axis alignment of a Stack's children. `stretch` gives each child the full width. */
export type StackAlign = "start" | "center" | "end" | "stretch";

/** Cross-axis alignment of a Cluster's children. */
export type ClusterAlign = "start" | "center" | "end" | "baseline" | "stretch";

/** Main-axis distribution of a Cluster's children. `between` pushes the ends apart. */
export type ClusterJustify = "start" | "center" | "end" | "between";

interface LayoutOwnProps {
  children?: ReactNode;
  /** Space between children, from the gap scale. */
  gap?: Gap;
  /** Replace the rendered element, e.g. `render={<ul />}` or `render={<section />}`. */
  render?: ReactElement;
  /** Layout only (margin, grid placement). */
  className?: string;
}

export interface StackOwnProps extends LayoutOwnProps {
  align?: StackAlign;
}

export type StackProps = StackOwnProps & Omit<ComponentPropsWithRef<"div">, keyof StackOwnProps>;

export interface ClusterOwnProps extends LayoutOwnProps {
  align?: ClusterAlign;
  justify?: ClusterJustify;
  /** Wrap onto new lines when the row is full. Off: one line, children shrink. */
  wrap?: boolean;
}

export type ClusterProps = ClusterOwnProps & Omit<ComponentPropsWithRef<"div">, keyof ClusterOwnProps>;

const alignClass: Record<ClusterAlign, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  baseline: "items-baseline",
  stretch: "items-stretch",
};

const justifyClass: Record<ClusterJustify, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
};

/** Vertical flow with a gap from the space scale. Spec: docs/components/stack.md. */
export function Stack({ children, gap = "md", align = "stretch", render, className, ...rest }: StackProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(
      { className: cn("flex min-w-0 flex-col", gapClass[gap], alignClass[align], className), children },
      rest,
    ),
  });
}

/** A row that wraps: buttons, badges, tags. Spec: docs/components/stack.md. */
export function Cluster({
  children,
  gap = "md",
  align = "center",
  justify = "start",
  wrap = true,
  render,
  className,
  ...rest
}: ClusterProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(
      {
        className: cn(
          "flex min-w-0",
          wrap ? "flex-wrap" : "flex-nowrap [&>*]:min-w-0",
          gapClass[gap],
          alignClass[align],
          justifyClass[justify],
          className,
        ),
        children,
      },
      rest,
    ),
  });
}
