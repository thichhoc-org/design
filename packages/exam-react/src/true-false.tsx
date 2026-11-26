"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn, focusRing, hitPadY, transitionColors } from "@thichhoc-org/ui";
import { useId } from "react";

import type { StatementKey, TrueFalseAnswer, TrueFalseQuestion } from "./logic/types.js";
import { Mark } from "./mark.js";
import { ExamMarkdown } from "./markdown.js";
import { fill, useExamStrings } from "./strings.js";

export interface TrueFalseListProps {
  question: TrueFalseQuestion;
  /** The question's label for accessible names: "Câu 5". */
  label: string;
  value?: TrueFalseAnswer | undefined;
  /** Called with the whole answer after one statement changes. */
  onValueChange?: (answer: TrueFalseAnswer) => void;
  readOnly?: boolean;
  /** Show ✓/✗ per statement and the key. */
  reveal?: boolean;
}

/**
 * The true/false answer area (docs/exam.md §5): each statement `a)` … with a two-option segmented control
 * `Đúng | Sai`. An unanswered statement has neither segment chosen — never a default.
 */
export function TrueFalseList({
  question,
  label,
  value,
  onValueChange,
  readOnly = false,
  reveal = false,
}: TrueFalseListProps) {
  const t = useExamStrings();
  const id = useId();
  const set = (key: StatementKey, v: boolean) => onValueChange?.({ ...value, [key]: v });

  return (
    <ul className="flex flex-col gap-2">
      {question.statements.map((s) => {
        const given = value?.[s.key];
        const answered = typeof given === "boolean";
        const truth = question.answer?.[s.key];
        const right = reveal && answered && given === truth;
        const textId = `${id}-${s.key}-text`;
        return (
          <li
            key={s.key}
            className={cn(
              "flex min-w-0 flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center",
              reveal
                ? right
                  ? "border-success bg-success-soft"
                  : "border-danger bg-danger-soft"
                : "border-rule bg-paper-card",
            )}
          >
            <span className="flex min-w-0 flex-1 gap-2 text-body text-ink">
              <span className="shrink-0 text-label font-semibold">{s.key})</span>
              <span className="flex min-w-0 flex-col gap-1">
                <ExamMarkdown id={textId} source={s.text} inline />
                {reveal && (
                  <span className="flex flex-wrap gap-1.5">
                    {right ? (
                      <Mark tone="right">{t.correct}</Mark>
                    ) : (
                      <Mark tone="wrong">{answered ? t.wrong : t.unanswered}</Mark>
                    )}
                    {typeof truth === "boolean" && (
                      <Mark tone="neutral">
                        {t.correctAnswer}: {truth ? t.true : t.false}
                      </Mark>
                    )}
                  </span>
                )}
              </span>
            </span>
            <RadioGroup
              aria-label={fill(t.statementLabel, { question: label, key: s.key })}
              aria-describedby={textId}
              value={answered ? String(given) : null}
              onValueChange={(v) => set(s.key, v === "true")}
              readOnly={readOnly}
              className="inline-flex h-control-md shrink-0 gap-1 self-start rounded-md bg-paper-shade p-1 sm:self-auto"
            >
              {([true, false] as const).map((option) => (
                <Radio.Root
                  key={String(option)}
                  value={String(option)}
                  className={cn(
                    "relative inline-flex min-w-16 items-center justify-center rounded-sm px-4 text-label text-ink-soft select-none",
                    hitPadY,
                    transitionColors,
                    focusRing,
                    readOnly ? "cursor-default" : "cursor-pointer hover:text-ink",
                    "data-checked:bg-paper-card data-checked:font-semibold data-checked:text-ink data-checked:shadow-1",
                  )}
                >
                  {option ? t.true : t.false}
                </Radio.Root>
              ))}
            </RadioGroup>
          </li>
        );
      })}
    </ul>
  );
}
