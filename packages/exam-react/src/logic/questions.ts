import type { Answer, Answers, Exam, Question } from "./types.js";

/**
 * The key an answer is stored under: `"<part number>-<n>"`, e.g. `"1-3"` for Câu 3 of Phần I. Part-qualified because
 * a part may restart its numbering at 1 (the 2025 papers do), so `n` alone is not unique.
 */
export function questionKey(partIndex: number, n: number): string {
  return `${partIndex + 1}-${n}`;
}

/** One question with where it sits. */
export interface QuestionRef {
  key: string;
  partIndex: number;
  /** Position in the whole exam, from 0. */
  index: number;
  question: Question;
}

/** Every question of the exam in paper order. */
export function listQuestions(exam: Exam): QuestionRef[] {
  const out: QuestionRef[] = [];
  exam.parts.forEach((part, partIndex) => {
    for (const question of part.questions) {
      out.push({ key: questionKey(partIndex, question.n), partIndex, index: out.length, question });
    }
  });
  return out;
}

/** Whether two questions share a number, so labels must name the part too ("PHẦN II, câu 1"). */
export function numbersRepeat(exam: Exam): boolean {
  const seen = new Set<number>();
  for (const part of exam.parts) {
    for (const q of part.questions) {
      if (seen.has(q.n)) return true;
      seen.add(q.n);
    }
  }
  return false;
}

/**
 * - `unanswered`: nothing given.
 * - `partial`: a true/false question with some statements still open. Counts as not answered.
 * - `answered`: complete.
 */
export type AnswerStatus = "unanswered" | "partial" | "answered";

/** How far a question is answered. Whitespace-only text is unanswered. */
export function answerStatus(question: Question, answer: Answer | undefined): AnswerStatus {
  if (answer === undefined || answer === null) return "unanswered";
  switch (question.type) {
    case "mcq":
      return typeof answer === "string" && question.choices.some((c) => c.key === answer) ? "answered" : "unanswered";
    case "true_false": {
      if (typeof answer !== "object") return "unanswered";
      const given = question.statements.filter((s) => typeof answer[s.key] === "boolean").length;
      if (given === 0) return "unanswered";
      return given === question.statements.length ? "answered" : "partial";
    }
    case "short_answer":
    case "essay":
      return typeof answer === "string" && answer.trim() !== "" ? "answered" : "unanswered";
  }
}

/** `answered` of `total` questions are complete (the "12/40" of the top bar). */
export function answeredCount(exam: Exam, answers: Answers): { answered: number; total: number } {
  const refs = listQuestions(exam);
  const answered = refs.filter((r) => answerStatus(r.question, answers[r.key]) === "answered").length;
  return { answered, total: refs.length };
}
