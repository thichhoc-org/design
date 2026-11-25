"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { ReactNode } from "react";

import { focusRing, transitionColors } from "./classes.js";
import { cn } from "./cn.js";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

/** `md` = control-md tall; `sm` = control-sm tall (hit area padded to 44). */
export type SegmentedControlSize = "sm" | "md";

export interface SegmentedControlProps<T extends string = string> {
  /** 2–5 mutually exclusive options. */
  options: readonly SegmentedOption<T>[];
  /** Accessible name of the group ("Chế độ xem"). */
  label: string;
  size?: SegmentedControlSize;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  disabled?: boolean;
  /** Fill the container's width, segments share it equally. */
  expand?: boolean;
  /** Layout only. */
  className?: string;
}

const segmentSizes: Record<SegmentedControlSize, string> = {
  sm: "px-3 text-small font-semibold before:absolute before:inset-x-0 before:-inset-y-1",
  md: "px-4 text-label",
};

/**
 * Switches between views of the same content (not a setting). Radio-group semantics: Tab enters on the chosen
 * segment, arrows move and choose. Spec: docs/components/segmented-control.md.
 */
export function SegmentedControl<T extends string = string>({
  options,
  label,
  size = "md",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  expand = false,
  className,
}: SegmentedControlProps<T>) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      defaultValue={defaultValue ?? options[0]?.value}
      onValueChange={(v) => onValueChange?.(v as T)}
      disabled={disabled}
      className={cn(
        "gap-1 rounded-md bg-paper-shade p-1",
        size === "sm" ? "h-control-sm" : "h-control-md",
        expand ? "flex w-full" : "inline-flex max-w-full",
        className,
      )}
    >
      {options.map((o) => (
        <Radio.Root
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            "relative inline-flex min-w-0 cursor-pointer items-center justify-center rounded-sm whitespace-nowrap text-ink-soft select-none",
            transitionColors,
            focusRing,
            "hover:text-ink data-checked:bg-paper-card data-checked:text-ink data-checked:shadow-1",
            "data-disabled:cursor-not-allowed data-disabled:opacity-45 data-disabled:hover:text-ink-soft",
            expand && "flex-1",
            segmentSizes[size],
          )}
        >
          <span className="truncate">{o.label}</span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
