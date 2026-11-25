"use client";

/*
 * Label, hint and error around a picker field (DatePicker, TimePicker). Unlike FieldShell it wires the ids itself, so
 * the control can be a button (a range, a month picker) as well as an input: `<label for>` names either, and the hint
 * or error describes it. Same look as FieldShell. Spec: docs/components/date-picker.md.
 */
import { useSyncExternalStore, type ReactNode } from "react";

import { fieldError, fieldHint, fieldLabel } from "./classes.js";
import { cn } from "./cn.js";
import type { FieldShellProps } from "./field.js";

interface PickerShellProps extends FieldShellProps {
  /** Id of the control the label names. */
  id: string;
  /** A group of controls (a range): the label names the group instead of one control. */
  group?: boolean;
  className?: string;
  children: ReactNode;
}

/** `aria-describedby` of a picker's control: the error while there is one, else the hint. */
export function describedBy(id: string, hint: ReactNode, error: string | undefined): string | undefined {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

export function PickerShell({ id, label, hideLabel = false, hint, error, group = false, className, children }: PickerShellProps) {
  const labelClass = cn(fieldLabel, hideLabel ? "sr-only" : "mb-1.5 block");
  return (
    <div
      role={group ? "group" : undefined}
      aria-labelledby={group ? `${id}-label` : undefined}
      aria-describedby={group ? describedBy(id, hint, error) : undefined}
      className={cn("flex min-w-0 flex-col", className)}
    >
      {group ? (
        <span id={`${id}-label`} className={labelClass}>
          {label}
        </span>
      ) : (
        <label id={`${id}-label`} htmlFor={id} className={labelClass}>
          {label}
        </label>
      )}
      {children}
      {!error && hint && (
        <p id={`${id}-hint`} className={cn(fieldHint, "mt-1.5")}>
          {hint}
        </p>
      )}
      {/* Always mounted, so a new error is announced when it appears. */}
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className={cn(fieldError, "mt-1.5")}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

const coarseQuery = "(pointer: coarse)";

function subscribeCoarse(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(coarseQuery);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True on a touch-first device (phones, tablets): where the browser's own date and time inputs are better. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    subscribeCoarse,
    () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(coarseQuery).matches,
    () => false,
  );
}
