"use client";

/*
 * The chips of a multi-value field (Select multiple, TreeSelect): one small pill per chosen value with a × that
 * removes it, and a "+n" once there are more than `maxTags`. Internal; spec: docs/components/select.md.
 */
import type { ReactNode } from "react";

import { transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CloseIcon } from "./icons.js";
import { formatString } from "./strings.js";
import { useStrings } from "./theme-provider.js";

/** One chip: paper-shade pill, small text, cut with "…". */
export const chipClass = cn(
  "inline-flex h-7 max-w-full min-w-0 items-center gap-1 rounded-sm bg-paper-shade ps-2 pe-1 text-small text-ink outline-none",
  "focus-visible:outline-solid focus-visible:outline-(length:--focus-inner-width) focus-visible:outline-focus-inner",
  "data-highlighted:outline-solid data-highlighted:outline-(length:--focus-inner-width) data-highlighted:outline-focus-inner",
);

/** The × of a chip: a 20 square drawn, its hit area grown to 44. */
export const chipRemoveClass = cn(
  "relative grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm text-ink-faint outline-none",
  "before:absolute before:-inset-3 hover:bg-rule hover:text-ink focus-visible:bg-rule focus-visible:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-icon-sm",
  transitionColors,
);

/** The "+n" after the shown chips. */
export const chipMoreClass = "inline-flex h-7 shrink-0 items-center rounded-sm px-2 text-small text-ink-soft tabular-nums";

export interface FieldChipItem {
  key: string;
  label: string;
}

export interface FieldChipsProps {
  items: readonly FieldChipItem[];
  /** Called with the chip's key; no × without it (read-only, disabled). */
  onRemove?: (key: string) => void;
  /** Chips beyond it collapse into "+n". */
  maxTags?: number;
  disabled?: boolean;
  /** After the chips, in the same wrapping row (an input). */
  children?: ReactNode;
  className?: string;
}

/** A wrapping row of chips, each with a remove button named "Bỏ {label}". */
export function FieldChips({ items, onRemove, maxTags, disabled = false, children, className }: FieldChipsProps) {
  const s = useStrings();
  const shown = maxTags === undefined ? items : items.slice(0, maxTags);
  const hidden = items.length - shown.length;
  return (
    <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-1", className)}>
      {shown.map((item) => (
        <span key={item.key} className={chipClass}>
          <span className="min-w-0 truncate">{item.label}</span>
          {onRemove && (
            <button
              type="button"
              disabled={disabled}
              aria-label={formatString(s.removeItem, { label: item.label })}
              className={chipRemoveClass}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onRemove(item.key);
              }}
            >
              <CloseIcon aria-hidden />
            </button>
          )}
        </span>
      ))}
      {hidden > 0 && (
        <span className={chipMoreClass} aria-label={formatString(s.selectedCount, { count: items.length })}>
          +{hidden}
        </span>
      )}
      {children}
    </div>
  );
}
