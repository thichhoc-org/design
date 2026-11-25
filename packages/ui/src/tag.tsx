"use client";

import { useState, type ReactNode } from "react";

import { focusRing, hitPad, hitPadY, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, CloseIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

export type TagTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface TagProps {
  /** One to three words. */
  children: ReactNode;
  /** Ignored when checkable. */
  tone?: TagTone;
  /** A small icon before the text. */
  icon?: ReactNode;
  /** Shows a close button that calls this. */
  onClose?: () => void;
  /** Name of the close button. Default: "Bỏ {children}" — required when `children` is not plain text. */
  closeLabel?: string;
  /** Makes the tag checkable: a toggle button. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Layout only. */
  className?: string;
}

// Every text/background pair here is in tokens.json `contrast.pairs` (AA in both schemes).
const tones: Record<TagTone, string> = {
  neutral: "border-rule bg-paper-shade text-ink-soft",
  accent: "border-transparent bg-accent-soft text-accent",
  success: "border-transparent bg-success-soft text-success",
  warning: "border-transparent bg-warning-soft text-warning",
  danger: "border-transparent bg-danger-soft text-danger",
};

const base =
  "relative inline-flex h-7 max-w-full shrink-0 items-center gap-1.5 rounded-pill border px-3 align-middle text-small font-medium whitespace-nowrap [&_svg]:size-icon-sm [&_svg]:shrink-0";

/**
 * A keyword, category or filter chip — closable or checkable. Not a status label (that is Badge). Spec:
 * docs/components/tag.md.
 */
export function Tag({
  children,
  tone = "neutral",
  icon,
  onClose,
  closeLabel,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  className,
}: TagProps) {
  const t = useStrings();
  const checkable = checked !== undefined || defaultChecked !== undefined || onCheckedChange !== undefined;
  const [own, setOwn] = useState(defaultChecked ?? false);
  const on = checked ?? own;

  if (checkable) {
    return (
      <button
        type="button"
        aria-pressed={on}
        disabled={disabled}
        onClick={() => {
          if (checked === undefined) setOwn(!on);
          onCheckedChange?.(!on);
        }}
        className={cn(
          base,
          hitPadY,
          "cursor-pointer",
          transitionColors,
          focusRing,
          on
            ? "border-accent bg-accent text-on-accent hover:border-accent-strong hover:bg-accent-strong"
            : "border-rule-strong bg-transparent text-ink-soft hover:bg-paper-shade",
          "disabled:cursor-not-allowed disabled:opacity-45",
          className,
        )}
      >
        {on ? <CheckIcon aria-hidden /> : icon}
        <span className="truncate">{children}</span>
      </button>
    );
  }

  const name = closeLabel ?? (typeof children === "string" || typeof children === "number" ? formatString(t.removeTag, { label: String(children) }) : t.close);
  return (
    <span className={cn(base, tones[tone], onClose && "pe-1", disabled && "opacity-45", className)}>
      {icon}
      <span className="truncate">{children}</span>
      {onClose && (
        <button
          type="button"
          aria-label={name}
          disabled={disabled}
          onClick={onClose}
          className={cn(
            "relative inline-grid size-6 shrink-0 cursor-pointer place-items-center rounded-pill text-current opacity-80 hover:bg-ink/10 hover:opacity-100",
            hitPad,
            transitionColors,
            focusRing,
            "disabled:cursor-not-allowed",
          )}
        >
          <CloseIcon aria-hidden />
        </button>
      )}
    </span>
  );
}
