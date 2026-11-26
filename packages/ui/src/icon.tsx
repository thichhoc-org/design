import type { ComponentType, ReactElement, SVGProps } from "react";
import { cloneElement, isValidElement } from "react";

import { cn } from "./cn.js";

/** `sm` = icon-sm (16, inline with small text), `md` = icon (20, controls and rows), `lg` = icon-lg (24, standalone). */
export type IconSize = "sm" | "md" | "lg";

/** `inherit` takes the surrounding text colour (currentColor); the others are token colours. */
export type IconTone = "inherit" | "soft" | "faint" | "accent" | "success" | "warning" | "danger";

/** Any icon component that draws an `<svg>` in currentColor, e.g. a lucide-react icon. */
export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export interface IconProps {
  /** A lucide-react icon (`icon={BookOpen}`) or an element (`icon={<BookOpen />}`). */
  icon?: IconComponent | ReactElement<SVGProps<SVGSVGElement>>;
  /**
   * A complete `<svg>` string from @thichhoc-org/brand, e.g. `monochromeSvg(24, { fraction: 1 })` for the daisy in
   * currentColor. Only pass trusted, generated markup: it is inlined as is.
   */
  svg?: string;
  size?: IconSize;
  tone?: IconTone;
  /** Accessible name. Without one the icon is decorative (`aria-hidden`), which is right next to visible text. */
  label?: string;
  /** Layout only. */
  className?: string;
}

const sizes: Record<IconSize, string> = {
  sm: "size-icon-sm",
  md: "size-icon",
  lg: "size-icon-lg",
};

const tones: Record<IconTone, string> = {
  inherit: "",
  soft: "text-ink-soft",
  faint: "text-ink-faint",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/**
 * One glyph at a token size. The set is Lucide on both platforms (lucide-react, lucide_icons_flutter); brand marks come
 * from @thichhoc-org/brand as `svg`. Spec: docs/components/icon.md.
 */
export function Icon({ icon, svg, size = "md", tone = "inherit", label, className }: IconProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  const box = cn("inline-block shrink-0", sizes[size], tones[tone], className);
  if (svg !== undefined) {
    return (
      <span
        {...a11y}
        className={cn(box, "[&>svg]:block [&>svg]:size-full")}
        // Trusted, generated markup from @thichhoc-org/brand (see the prop's doc).
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }
  if (isValidElement(icon)) {
    return cloneElement(icon, { ...a11y, className: cn(box, icon.props.className) } as SVGProps<SVGSVGElement>);
  }
  if (icon) {
    const Glyph = icon;
    return <Glyph {...a11y} className={box} />;
  }
  return null;
}
