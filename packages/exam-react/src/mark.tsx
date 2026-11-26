import { cn } from "@thichhoc-org/ui";
import { Check, Minus, X } from "lucide-react";
import type { ReactNode } from "react";

/** `right` ✓ success, `wrong` ✗ danger, `partial` – warning, `neutral` no colour. */
export type MarkTone = "right" | "wrong" | "partial" | "neutral";

const tones: Record<MarkTone, string> = {
  right: "bg-success-soft text-success",
  wrong: "bg-danger-soft text-danger",
  partial: "bg-warning-soft text-warning",
  neutral: "bg-paper-shade text-ink-soft",
};

const icons: Record<MarkTone, ReactNode> = {
  right: <Check aria-hidden />,
  wrong: <X aria-hidden />,
  partial: <Minus aria-hidden />,
  neutral: null,
};

/**
 * A review mark: a glyph and a word, never colour alone (docs/exam.md §3). Caption type on the matching `-soft`
 * background, like a soft Badge.
 */
export function Mark({
  tone,
  children,
  id,
  className,
}: {
  tone: MarkTone;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <span
      id={id}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-caption font-semibold whitespace-nowrap",
        "[&_svg]:size-icon-sm [&_svg]:shrink-0",
        tones[tone],
        className,
      )}
    >
      {icons[tone]}
      {children}
    </span>
  );
}
