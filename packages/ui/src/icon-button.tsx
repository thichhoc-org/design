"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { focusRing, hitPad, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { Spinner } from "./spinner.js";

export type IconButtonVariant = "ghost" | "secondary" | "primary";

/** `md` = control-md square; `sm` = control-sm square with the hit area padded to 44. */
export type IconButtonSize = "sm" | "md";

interface IconButtonOwnProps {
  /** The glyph, e.g. a lucide icon. Sized by the button. */
  icon: ReactNode;
  /** Required: the accessible name ("Đóng", "Quay lại"). There is no visible text to fall back on. */
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Busy: a spinner replaces the icon; keeps focus, ignores presses. */
  loading?: boolean;
  /** Layout only. */
  className?: string;
}

export type IconButtonProps = IconButtonOwnProps &
  Omit<ComponentPropsWithRef<"button">, keyof IconButtonOwnProps | "children" | "aria-label">;

const variants: Record<IconButtonVariant, string> = {
  ghost: "border-transparent bg-transparent text-ink-soft hover:bg-paper-shade hover:text-ink active:bg-paper-shade",
  secondary: "border-rule-strong bg-paper-card text-ink hover:bg-paper-shade active:bg-paper-shade",
  primary: "border-transparent bg-accent text-on-accent hover:bg-accent-strong active:bg-accent-strong",
};

const sizes: Record<IconButtonSize, string> = {
  sm: cn("size-control-sm [&_svg]:size-icon-sm", hitPad, "before:rounded-pill"),
  md: "size-control-md [&_svg]:size-icon",
};

/** Class string of an icon button, for elements another primitive renders (Dialog.Close). */
export function iconButtonClass({
  variant = "ghost",
  size = "md",
}: Pick<IconButtonOwnProps, "variant" | "size"> = {}): string {
  return cn(
    "relative inline-grid shrink-0 cursor-pointer place-items-center rounded-pill border",
    "data-disabled:cursor-not-allowed data-disabled:opacity-45",
    transitionColors,
    focusRing,
    variants[variant],
    sizes[size],
  );
}

/** A round button with only an icon. Spec: docs/components/icon-button.md. */
export function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "md",
  loading = false,
  disabled = false,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <BaseButton
      {...rest}
      type={type}
      aria-label={label}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={loading}
      className={cn(iconButtonClass({ variant, size }), loading && "cursor-progress data-disabled:opacity-100", className)}
    >
      {loading ? <Spinner size="sm" label={null} /> : <span aria-hidden className="inline-flex">{icon}</span>}
    </BaseButton>
  );
}
