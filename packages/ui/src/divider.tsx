import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "./cn.js";

export type DividerOrientation = "horizontal" | "vertical";

/** Where the text of a labelled divider sits on the line. */
export type DividerLabelAlign = "start" | "center" | "end";

export interface DividerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** `vertical` separates items in a row (a toolbar, "Sửa | Xoá"); it takes the row's height. */
  orientation?: DividerOrientation;
  /** A dashed rule: a softer break, or a cut line ("Phần tự luận" on an exam sheet). */
  dashed?: boolean;
  /** Text on the line ("hoặc", a section name). Horizontal only. */
  children?: ReactNode;
  labelAlign?: DividerLabelAlign;
}

/** A hairline between groups of content. Spec: docs/components/divider.md. */
export function Divider({
  orientation = "horizontal",
  dashed = false,
  children,
  labelAlign = "center",
  className,
  ...rest
}: DividerProps) {
  const style = dashed ? "border-dashed" : "border-solid";
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        {...rest}
        className={cn("mx-2 inline-block w-0 self-stretch border-s border-rule", style, "min-h-[1em]", className)}
      />
    );
  }
  if (children === undefined || children === null || children === false) {
    return <div role="separator" {...rest} className={cn("my-4 h-0 w-full border-t border-rule", style, className)} />;
  }
  // A separator's children are presentational: the text is read through aria-label when it is a string.
  const line = cn("h-0 min-w-4 border-t border-rule", style);
  return (
    <div
      role="separator"
      aria-label={typeof children === "string" ? children : undefined}
      {...rest}
      className={cn("my-4 flex w-full items-center gap-3 text-small text-ink-faint", className)}
    >
      <span aria-hidden className={cn(line, labelAlign === "start" ? "w-4 shrink-0" : "flex-1")} />
      <span className="min-w-0 shrink text-center">{children}</span>
      <span aria-hidden className={cn(line, labelAlign === "end" ? "w-4 shrink-0" : "flex-1")} />
    </div>
  );
}
