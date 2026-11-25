"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn, focusRing, transitionColors } from "@thichhoc-org/ui";
import { useId, useRef, type KeyboardEvent } from "react";

import type { ChoiceKey, McqQuestion } from "./logic/types.js";
import { Mark } from "./mark.js";
import { ExamMarkdown } from "./markdown.js";
import { fill, useExamStrings } from "./strings.js";

export interface ChoiceListProps {
  question: McqQuestion;
  /** The question's label for accessible names: "Câu 3" (or "PHẦN II, câu 1"). */
  label: string;
  value?: ChoiceKey | undefined;
  onValueChange?: (key: ChoiceKey) => void;
  /** Shown and announced, but not changeable (review, a checked practice question, time up). */
  readOnly?: boolean;
  /** Show the key: ✓ on the correct choice, ✗ on a wrong pick, "Bạn chọn" on the pick. */
  reveal?: boolean;
}

/**
 * The MCQ answer area (docs/exam.md §5): one full-width row per choice (≥ 44 px), key in a circle; the pick is a
 * filled accent circle on an accent-soft row. Radio-group keyboard (Tab enters, arrows move and choose) plus the
 * letter keys: `A`–`F` choose that option.
 */
export function ChoiceList({
  question,
  label,
  value,
  onValueChange,
  readOnly = false,
  reveal = false,
}: ChoiceListProps) {
  const t = useExamStrings();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const keys = question.choices.map((c) => c.key);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const key = e.key.toUpperCase() as ChoiceKey;
    if (!keys.includes(key)) return;
    e.preventDefault();
    if (!readOnly) onValueChange?.(key);
    root.current?.querySelector<HTMLElement>(`[data-choice="${key}"]`)?.focus();
  };

  return (
    <RadioGroup
      ref={root}
      aria-label={label}
      value={value ?? null}
      onValueChange={(v) => onValueChange?.(v as ChoiceKey)}
      readOnly={readOnly}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-2"
    >
      {question.choices.map((c) => {
        const picked = value === c.key;
        const isKey = reveal && question.answer === c.key;
        const wrongPick = reveal && picked && !isKey;
        const markId = `${id}-${c.key}-mark`;
        const marked = isKey || (reveal && picked);
        return (
          <Radio.Root
            key={c.key}
            value={c.key}
            data-choice={c.key}
            aria-labelledby={`${id}-${c.key}-name ${id}-${c.key}-text`}
            aria-describedby={marked ? markId : undefined}
            className={cn(
              "group flex min-h-hit min-w-0 items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-body text-ink",
              transitionColors,
              focusRing,
              readOnly ? "cursor-default" : "cursor-pointer hover:border-accent",
              isKey
                ? "border-success bg-success-soft"
                : wrongPick
                  ? "border-danger bg-danger-soft"
                  : "border-rule data-checked:border-accent data-checked:bg-accent-soft",
              !reveal && !readOnly && "bg-paper-card",
            )}
          >
            <span id={`${id}-${c.key}-name`} className="sr-only">
              {fill(t.choiceLabel, { question: label, key: c.key })}
            </span>
            <span
              aria-hidden
              className={cn(
                "grid size-control-sm shrink-0 place-items-center rounded-pill border-2 text-label font-semibold",
                transitionColors,
                picked ? "border-accent bg-accent text-on-accent" : "border-rule-strong bg-paper-card text-ink",
              )}
            >
              {c.key}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1 self-center">
              <ExamMarkdown id={`${id}-${c.key}-text`} source={c.text} inline />
              {marked && (
                <span id={markId} className="flex flex-wrap gap-1.5">
                  {isKey && <Mark tone="right">{t.correctAnswer}</Mark>}
                  {wrongPick && <Mark tone="wrong">{t.wrong}</Mark>}
                  {picked && <Mark tone="neutral">{t.yourPick}</Mark>}
                </span>
              )}
            </span>
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}
