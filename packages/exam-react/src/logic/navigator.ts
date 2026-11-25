import { answerStatus, listQuestions, type AnswerStatus } from "./questions.js";
import type { Answers, Exam } from "./types.js";

export interface NavigatorItem {
  key: string;
  n: number;
  status: AnswerStatus;
  flagged: boolean;
  current: boolean;
}

export interface NavigatorGroup {
  partIndex: number;
  label: string;
  heading?: string;
  items: NavigatorItem[];
}

/** The navigator grid: one group per part, one item per question with its state (docs/exam.md §8, §12). */
export function navigatorGroups(
  exam: Exam,
  answers: Answers,
  flagged: Iterable<string> = [],
  current?: string,
): NavigatorGroup[] {
  const flags = new Set(flagged);
  const groups: NavigatorGroup[] = exam.parts.map((p, partIndex) => ({
    partIndex,
    label: p.label,
    ...(p.heading === undefined ? {} : { heading: p.heading }),
    items: [],
  }));
  for (const ref of listQuestions(exam)) {
    groups[ref.partIndex]!.items.push({
      key: ref.key,
      n: ref.question.n,
      status: answerStatus(ref.question, answers[ref.key]),
      flagged: flags.has(ref.key),
      current: ref.key === current,
    });
  }
  return groups;
}

/** What the submit dialog lists. A partly answered true/false question counts as unanswered. */
export interface SubmitSummary {
  total: number;
  answered: number;
  unanswered: number;
  flagged: number;
}

export function submitSummary(exam: Exam, answers: Answers, flagged: Iterable<string> = []): SubmitSummary {
  const refs = listQuestions(exam);
  const keys = new Set(refs.map((r) => r.key));
  const answered = refs.filter((r) => answerStatus(r.question, answers[r.key]) === "answered").length;
  const flags = new Set([...flagged].filter((k) => keys.has(k)));
  return { total: refs.length, answered, unanswered: refs.length - answered, flagged: flags.size };
}

/**
 * The key `step` questions away from `key` in paper order (−1 previous, +1 next), or `null` past either end. Among
 * `keys` only, when given (the "Câu sai" filter).
 */
export function stepQuestion(exam: Exam, key: string, step: number, keys?: readonly string[]): string | null {
  const order = keys ?? listQuestions(exam).map((r) => r.key);
  const i = order.indexOf(key);
  if (i === -1) return order[0] ?? null;
  return order[i + step] ?? null;
}
