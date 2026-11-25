"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { Spinner } from "./spinner.js";

/**
 * - `primary`: filled accent. One per screen.
 * - `secondary`: card surface with a strong border.
 * - `ghost`: accent text, no surface until hovered.
 * - `danger`: filled danger, for the confirming step of a destructive action.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

/** Heights: `sm` control-sm (hit area padded to 44), `md` control-md, `lg` control-lg. */
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonOwnProps {
  /** The label. Keep it a verb: "Lưu", "Bắt đầu học". */
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon before the label. */
  leading?: ReactNode;
  /** Icon after the label. */
  trailing?: ReactNode;
  /** Fill the container's width. */
  expand?: boolean;
  /** Busy: a spinner replaces the content, the width stays, the button keeps focus but ignores presses. */
  loading?: boolean;
  /** Renders an `<a>` with the button's look (navigation). `loading` / `disabled` do not apply to links. */
  href?: string;
  /**
   * Replace the rendered link element, e.g. `render={<Link href="/khoa-hoc" />}` for next/link. Implies link mode
   * like `href`.
   */
  render?: ReactElement;
  /** Layout only (margin, grid placement). Do not restyle through it. */
  className?: string;
}

export type ButtonProps = ButtonOwnProps & Omit<ComponentPropsWithRef<"button">, keyof ButtonOwnProps>;

const variants: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-accent text-on-accent hover:bg-accent-strong active:bg-accent-strong",
  secondary: "border-rule-strong bg-paper-card text-ink hover:bg-paper-shade active:bg-paper-shade",
  ghost: "border-transparent bg-transparent text-accent hover:bg-accent-soft active:bg-accent-soft",
  danger: "border-transparent bg-danger text-on-accent hover:bg-danger/90 active:bg-danger/85",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm gap-1.5 rounded-md px-3 text-label before:absolute before:inset-x-0 before:-inset-y-1 [&_svg]:size-icon-sm",
  md: "h-control-md gap-2 rounded-md px-4 text-label [&_svg]:size-icon",
  lg: "h-control-lg gap-2 rounded-lg px-6 text-body font-semibold [&_svg]:size-icon",
};

/** Class string of a button, for elements another primitive renders (a Dialog.Close styled as a button). */
export function buttonClass({
  variant = "primary",
  size = "md",
  expand = false,
}: Pick<ButtonOwnProps, "variant" | "size" | "expand"> = {}): string {
  return cn(
    "relative inline-flex max-w-full min-w-0 shrink-0 cursor-pointer items-center justify-center border whitespace-nowrap no-underline select-none",
    transitionColors,
    focusRing,
    variants[variant],
    sizes[size],
    expand && "w-full",
  );
}

/** The action button. Spec: docs/components/button.md. */
export function Button({
  children,
  variant = "primary",
  size = "md",
  leading,
  trailing,
  expand = false,
  loading = false,
  disabled = false,
  href,
  render,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  const isLink = href !== undefined || render !== undefined;
  const content = (
    <>
      {leading && <span className="inline-flex shrink-0">{leading}</span>}
      <span className="truncate">{children}</span>
      {trailing && <span className="inline-flex shrink-0">{trailing}</span>}
    </>
  );

  const link = useRender({
    enabled: isLink,
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      { className: cn(buttonClass({ variant, size, expand }), className), children: content },
      href === undefined ? {} : { href },
      rest as ComponentPropsWithRef<"a">,
    ),
  });
  if (isLink) return link;

  const inactive = disabled || loading;
  return (
    <BaseButton
      {...rest}
      type={type}
      disabled={inactive}
      focusableWhenDisabled={loading}
      aria-busy={loading || undefined}
      className={cn(
        buttonClass({ variant, size, expand }),
        disabled && !loading && "cursor-not-allowed opacity-45",
        loading && "cursor-progress",
        className,
      )}
    >
      {loading ? (
        <>
          {/* Hidden, not removed: it keeps the width and the accessible name. */}
          <span className="inline-flex min-w-0 items-center gap-[inherit] opacity-0">{content}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner size="sm" label={null} />
          </span>
        </>
      ) : (
        content
      )}
    </BaseButton>
  );
}
