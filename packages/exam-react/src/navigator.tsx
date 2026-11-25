"use client";

import { cn, focusRing, transitionColors } from "@thichhoc-org/ui";
import { Check, Flag, Minus, X } from "lucide-react";
import type { ReactNode } from "react";

import type { NavigatorGroup, NavigatorItem } from "./logic/navigator.js";
import type { QuestionScore } from "./logic/scoring.js";
import { fill, useExamStrings, type ExamStrings } from "./strings.js";

export interface ExamNavigatorProps {
  /** From `navigatorGroups(exam, answers, flagged, current)`. */
  groups: readonly NavigatorGroup[];
  /** Go to a question. */
  onNavigate: (key: string) => void;
  /** Review: each item shows its mark (✓ / ✗ / –) instead of the answered state. */
  scores?: Readonly<Record<string, QuestionScore>> | undefined;
  /** Keys hidden by a filter ("Câu sai"); their buttons are left out. */
  visible?: ReadonlySet<string> | undefined;
  /** When parts restart numbering, labels name the part. */
  partInLabels?: boolean;
  /** Layout only. */
  className?: string;
}

function itemLabel(
  t: ExamStrings,
  group: NavigatorGroup,
  item: NavigatorItem,
  partInLabels: boolean,
  score?: QuestionScore,
): string {
  const name = partInLabels
    ? fill(t.questionInPart, { part: group.label, n: item.n })
    : fill(t.question, { n: item.n });
  const states = [
    score
      ? t[score.status]
      : item.status === "answered"
        ? t.statusAnswered
        : item.status === "partial"
          ? t.statusPartial
          : t.statusUnanswered,
  ];
  if (item.flagged) states.push(t.statusFlagged);
  return [name, ...states].join(", ");
}

const reviewLook: Record<QuestionScore["status"], { className: string; icon: ReactNode }> = {
  correct: { className: "border-success bg-success-soft text-ink", icon: <Check aria-hidden /> },
  partial: { className: "border-warning bg-warning-soft text-ink", icon: <Minus aria-hidden /> },
  wrong: { className: "border-danger bg-danger-soft text-ink", icon: <X aria-hidden /> },
  unanswered: { className: "border-danger bg-danger-soft text-ink", icon: <X aria-hidden /> },
  ungraded: { className: "border-rule-strong bg-paper-card text-ink", icon: null },
};

/**
 * The question grid, grouped by part (docs/exam.md §8): unanswered = outline, answered = filled accent-soft, partly
 * answered = dashed outline, flagged = pollen corner + flag icon, current = an inset ring and `aria-current`. In
 * review the marks replace the answered state. A side column from `lg`, a Sheet on phones (ExamView places it).
 */
export function ExamNavigator({
  groups,
  onNavigate,
  scores,
  visible,
  partInLabels = false,
  className,
}: ExamNavigatorProps) {
  const t = useExamStrings();
  return (
    <nav aria-label={t.navigator} className={cn("flex min-w-0 flex-col gap-4", className)}>
      {groups.map((g) => {
        const items = visible ? g.items.filter((i) => visible.has(i.key)) : g.items;
        if (items.length === 0) return null;
        return (
          <section key={g.partIndex} aria-label={g.label} className="flex flex-col gap-2">
            <h3 className="text-caption font-semibold tracking-wide text-ink-soft uppercase">{g.label}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(var(--hit),1fr))] gap-1.5">
              {items.map((item) => {
                const score = scores?.[item.key];
                const look = score ? reviewLook[score.status] : undefined;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-label={itemLabel(t, g, item, partInLabels, score)}
                      aria-current={item.current ? "true" : undefined}
                      onClick={() => onNavigate(item.key)}
                      className={cn(
                        "relative flex size-full min-h-hit min-w-hit cursor-pointer items-center justify-center gap-0.5 rounded-md border text-label tabular-nums",
                        "[&_svg]:size-3 [&_svg]:shrink-0",
                        transitionColors,
                        focusRing,
                        look
                          ? look.className
                          : item.status === "answered"
                            ? "border-accent-soft bg-accent-soft font-semibold text-ink"
                            : item.status === "partial"
                              ? "border-dashed border-accent bg-paper-card text-ink"
                              : "border-rule-strong bg-paper-card text-ink hover:border-accent",
                        item.current && "inset-ring-2 inset-ring-ink",
                      )}
                    >
                      {look?.icon}
                      {item.n}
                      {item.flagged && (
                        <>
                          <span
                            aria-hidden
                            className="absolute end-0 top-0 size-3 rounded-se-md bg-pollen [clip-path:polygon(0_0,100%_0,100%_100%)]"
                          />
                          <Flag aria-hidden className="absolute start-0.5 top-0.5 fill-pollen" />
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!scores && <Legend t={t} />}
    </nav>
  );
}

function Legend({ t }: { t: ExamStrings }) {
  const swatch = "inline-block size-4 shrink-0 rounded-sm border";
  const items: [ReactNode, string][] = [
    [<span className={cn(swatch, "border-rule-strong bg-paper-card")} />, t.statusUnanswered],
    [<span className={cn(swatch, "border-accent-soft bg-accent-soft")} />, t.statusAnswered],
    [<Flag className="size-icon-sm fill-pollen" />, t.statusFlagged],
    [<span className={cn(swatch, "border-rule-strong inset-ring-2 inset-ring-ink")} />, t.legendCurrent],
  ];
  // Hidden from screen readers: every navigator button already says its state in words.
  return (
    <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-soft">
      {items.map(([glyph, text]) => (
        <li key={text} className="flex items-center gap-1.5">
          {glyph}
          <span className="inline-block first-letter:uppercase">{text}</span>
        </li>
      ))}
    </ul>
  );
}
