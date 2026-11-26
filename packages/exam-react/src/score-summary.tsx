"use client";

import { formatNumber } from "@thichhoc-org/markdown";
import { cn } from "@thichhoc-org/ui";

import type { ExamScore } from "./logic/scoring.js";
import type { Exam } from "./logic/types.js";
import { fill, useExamStrings } from "./strings.js";

export interface ScoreSummaryProps {
  exam: Exam;
  /** From `scoreExam(exam, answers)`. */
  score: ExamScore;
  /** Layout only. */
  className?: string;
}

/** Review mode's head: the total and the score of each part (docs/exam.md §8). Essays are listed as marked later. */
export function ScoreSummary({ exam, score, className }: ScoreSummaryProps) {
  const t = useExamStrings();
  return (
    <section
      aria-label={t.score}
      className={cn("flex flex-col gap-4 rounded-lg border border-rule bg-paper-card p-4 shadow-1 sm:p-6", className)}
    >
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-label text-ink-soft">{t.score}</span>
        <span className="font-display text-h2 text-ink tabular-nums">
          {formatNumber(score.points)}
          <span className="text-title text-ink-soft"> / {formatNumber(score.max)}</span>
        </span>
      </p>
      {score.ungradedMax > 0 && (
        <p className="text-small text-ink-soft">{fill(t.ungradedNote, { points: formatNumber(score.ungradedMax) })}</p>
      )}
      <table className="w-full border-collapse text-body">
        <caption className="mb-2 text-left text-label text-ink">{t.scoreByPart}</caption>
        <tbody>
          {score.parts.map((p) => {
            const part = exam.parts[p.partIndex];
            return (
              <tr key={p.partIndex} className="border-t border-rule">
                <th scope="row" className="py-2 pe-3 text-left font-normal">
                  <span className="font-semibold">{p.label}</span>
                  {part?.heading && <span className="text-ink-soft"> · {part.heading}</span>}
                </th>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">
                  {p.max > 0
                    ? fill(t.earned, { points: formatNumber(p.points), max: formatNumber(p.max) })
                    : t.ungraded}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
