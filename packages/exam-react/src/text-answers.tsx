"use client";

import { IconButton, TextField } from "@thichhoc-org/ui";
import { Diff } from "lucide-react";
import { useId } from "react";

import { normalizeShortAnswer, resolveFormat, validateShortAnswer } from "./logic/short-answer.js";
import type { EssayQuestion, ShortAnswerQuestion } from "./logic/types.js";
import { Mark } from "./mark.js";
import { fill, useExamStrings } from "./strings.js";

export interface ShortAnswerFieldProps {
  question: ShortAnswerQuestion;
  /** The question's label for the accessible name: "Câu 6". */
  label: string;
  value?: string | undefined;
  onValueChange?: (text: string) => void;
  readOnly?: boolean;
  /** Show the student's answer next to the key and the accepted alternatives. */
  reveal?: boolean;
  /** Whether `value` matched the key (from scoring), when `reveal`. */
  right?: boolean;
}

/**
 * The short-answer field (docs/exam.md §5): one text field validated against `answerFormat` — at most `cells`
 * characters, and for numbers only digits, `-` and `,`. Phones get the decimal keypad; since many of those have no
 * minus key, a "Đổi dấu" button flips the sign.
 */
export function ShortAnswerField({
  question,
  label,
  value = "",
  onValueChange,
  readOnly = false,
  reveal = false,
  right = false,
}: ShortAnswerFieldProps) {
  const t = useExamStrings();
  const nameId = useId();
  const format = resolveFormat(question.answerFormat);
  const numeric = format.charset === "number";
  const problem = validateShortAnswer(value, format);
  const error =
    problem === "charset"
      ? t.errorCharset
      : problem === "shape"
        ? t.errorShape
        : problem === "length"
          ? fill(t.errorLength, { cells: format.cells })
          : undefined;

  const toggleSign = () => {
    const s = value.trim();
    onValueChange?.(s.startsWith("-") || s.startsWith("−") ? s.slice(1) : `-${s}`);
  };

  if (reveal) {
    const key = question.answer;
    const others = (question.accept ?? []).filter(
      (a) => normalizeShortAnswer(a, format.charset) !== normalizeShortAnswer(key ?? "", format.charset),
    );
    return (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 text-body text-ink">
        <dt className="text-label text-ink-soft">{t.yourAnswer}</dt>
        <dd className="flex flex-wrap items-center gap-2">
          <span className="font-mono">{value.trim() === "" ? t.noAnswer : value}</span>
          {value.trim() === "" ? (
            <Mark tone="wrong">{t.unanswered}</Mark>
          ) : right ? (
            <Mark tone="right">{t.correct}</Mark>
          ) : (
            <Mark tone="wrong">{t.wrong}</Mark>
          )}
        </dd>
        {key !== undefined && (
          <>
            <dt className="text-label text-ink-soft">{t.correctAnswer}</dt>
            <dd className="font-mono">{key}</dd>
          </>
        )}
        {others.length > 0 && (
          <>
            <dt className="text-label text-ink-soft">{t.accepted}</dt>
            <dd className="font-mono">{others.join("; ")}</dd>
          </>
        )}
      </dl>
    );
  }

  return (
    <>
      {/* The accessible name carries the question number; the visible label stays short inside the card. */}
      <span id={nameId} hidden>
        {fill(t.shortAnswerLabel, { question: label })}
      </span>
      <TextField
        label={t.shortAnswerField}
        aria-labelledby={nameId}
        value={value}
        onValueChange={(v) => onValueChange?.(v)}
        readOnly={readOnly}
        inputMode={numeric ? "decimal" : "text"}
        autoComplete="off"
        spellCheck={false}
        hint={numeric ? t.shortAnswerHint : fill(t.shortAnswerTextHint, { cells: format.cells })}
        error={error}
        className="max-w-reader sm:w-64"
        suffix={
          numeric && !readOnly ? (
            <IconButton icon={<Diff />} label={t.toggleSign} size="sm" onClick={toggleSign} />
          ) : undefined
        }
      />
    </>
  );
}

export interface EssayFieldProps {
  question: EssayQuestion;
  label: string;
  value?: string | undefined;
  onValueChange?: (text: string) => void;
  readOnly?: boolean;
}

/** The essay field (docs/exam.md §5): a multi-line text field. Marking is out of scope. */
export function EssayField({ label, value = "", onValueChange, readOnly = false }: EssayFieldProps) {
  const t = useExamStrings();
  const nameId = useId();
  return (
    <>
      <span id={nameId} hidden>
        {fill(t.essayLabel, { question: label })}
      </span>
      <TextField
        label={t.essayField}
        aria-labelledby={nameId}
        multiline
        rows={6}
        value={value}
        onValueChange={(v) => onValueChange?.(v)}
        readOnly={readOnly}
      />
    </>
  );
}
