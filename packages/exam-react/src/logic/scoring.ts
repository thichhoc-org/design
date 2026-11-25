import { answerStatus, listQuestions } from "./questions.js";
import { matchesShortAnswer } from "./short-answer.js";
import type { Answer, Answers, Exam, Question, TrueFalseAnswer, TrueFalseQuestion } from "./types.js";

/*
 * Scoring of the 2025 Vietnamese format (Quyết định 764/QĐ-BGDĐT): the rules, word for word, are docs/exam.md §11.
 * The Flutter renderer implements the same text; the tests in scoring.test.ts are the shared cases.
 */

/** Points of a fully correct true/false question by number of correct statements (4 statements): 0, 1, 2, 3, 4. */
export const TRUE_FALSE_STEPS = [0, 0.1, 0.25, 0.5, 1] as const;

/** Points per correct MCQ answer when the question gives none. */
export const MCQ_POINTS = 0.25;
/** Points of a true/false question (all statements right) when the question gives none. */
export const TRUE_FALSE_POINTS = 1;
/** Points per correct short answer: 0.5 in Toán, 0.25 in every other subject. */
export const SHORT_ANSWER_POINTS = { math: 0.5, other: 0.25 } as const;

/** Whether the exam's subject is mathematics ("Toán", any case or Unicode form). */
export function isMathSubject(subject: string): boolean {
  return subject.normalize("NFC").trim().toLocaleLowerCase("vi") === "toán";
}

/**
 * The most a question can earn: its own `points`, else the 2025 default for its type (MCQ 0.25; true/false 1; short
 * answer 0.5 in Toán, 0.25 otherwise). An essay without `points` is worth the sum of its subparts' points, else 0.
 */
export function maxPoints(question: Question, exam: Pick<Exam, "subject">): number {
  if (question.points !== undefined) return question.points;
  switch (question.type) {
    case "mcq":
      return MCQ_POINTS;
    case "true_false":
      return TRUE_FALSE_POINTS;
    case "short_answer":
      return isMathSubject(exam.subject) ? SHORT_ANSWER_POINTS.math : SHORT_ANSWER_POINTS.other;
    case "essay":
      return round((question.subparts ?? []).reduce((sum, s) => sum + (s.points ?? 0), 0));
  }
}

/**
 * Share of a true/false question's points for `correct` right statements out of `total`. With 4 statements: the
 * official steps 0.1 / 0.25 / 0.5 / 1 of the points (so 0.1, 0.25, 0.5, 1 point at the default 1). Any other count is
 * not an official format and earns `correct / total` of the points.
 */
export function trueFalseShare(correct: number, total: number): number {
  if (total <= 0 || correct <= 0) return 0;
  if (correct >= total) return 1;
  if (total === 4) return TRUE_FALSE_STEPS[correct] ?? 0;
  return correct / total;
}

/** How many statements were answered the same as the key; an unanswered statement is not correct. */
export function correctStatements(question: TrueFalseQuestion, answer: TrueFalseAnswer | undefined): number {
  const key = question.answer;
  if (!key || !answer) return 0;
  return question.statements.filter((s) => typeof answer[s.key] === "boolean" && answer[s.key] === key[s.key]).length;
}

/**
 * - `correct`: full points. `partial`: some points (true/false only). `wrong`: answered, no points.
 * - `unanswered`: nothing given, no points (counted as wrong for the "Câu sai" filter).
 * - `ungraded`: no automatic mark — an essay, or a question without a key.
 */
export type ScoreStatus = "correct" | "partial" | "wrong" | "unanswered" | "ungraded";

export interface QuestionScore {
  key: string;
  status: ScoreStatus;
  /** Points earned (0 when ungraded). */
  points: number;
  /** The most it can earn. */
  max: number;
  /** True/false only: statements answered right, out of `statementCount`. */
  correctStatements?: number;
  statementCount?: number;
}

/** Whether the question has a key the renderer can mark against. */
export function hasKey(question: Question): boolean {
  switch (question.type) {
    case "mcq":
    case "short_answer":
      return question.answer !== undefined;
    case "true_false":
      return (
        question.answer !== undefined && question.statements.every((s) => typeof question.answer?.[s.key] === "boolean")
      );
    case "essay":
      return false;
  }
}

/** Marks one question. */
export function scoreQuestion(
  question: Question,
  answer: Answer | undefined,
  exam: Pick<Exam, "subject">,
  key = "",
): QuestionScore {
  const max = maxPoints(question, exam);
  const base = { key, max };
  if (!hasKey(question)) return { ...base, status: "ungraded", points: 0 };
  const status = answerStatus(question, answer);

  if (question.type === "true_false") {
    const total = question.statements.length;
    const tf = typeof answer === "object" ? answer : undefined;
    const correct = correctStatements(question, tf);
    const points = round(max * trueFalseShare(correct, total));
    return {
      ...base,
      points,
      correctStatements: correct,
      statementCount: total,
      status:
        status === "unanswered" ? "unanswered" : correct === total ? "correct" : correct > 0 ? "partial" : "wrong",
    };
  }

  if (status === "unanswered") return { ...base, status, points: 0 };
  const right =
    question.type === "mcq"
      ? answer === question.answer
      : question.type === "short_answer" && typeof answer === "string" && matchesShortAnswer(question, answer);
  return { ...base, status: right ? "correct" : "wrong", points: right ? max : 0 };
}

export interface PartScore {
  partIndex: number;
  label: string;
  /** Points earned in the graded questions. */
  points: number;
  /** The most the graded questions can earn. */
  max: number;
  /** The most the ungraded questions (essays) are worth; not in `max`. */
  ungradedMax: number;
}

export interface ExamScore {
  points: number;
  max: number;
  ungradedMax: number;
  parts: PartScore[];
  /** By question key. */
  questions: Record<string, QuestionScore>;
}

/** Marks the whole attempt: per question, per part and in total. Totals are rounded to 3 decimals. */
export function scoreExam(exam: Exam, answers: Answers): ExamScore {
  const parts: PartScore[] = exam.parts.map((p, partIndex) => ({
    partIndex,
    label: p.label,
    points: 0,
    max: 0,
    ungradedMax: 0,
  }));
  const questions: Record<string, QuestionScore> = {};
  for (const ref of listQuestions(exam)) {
    const s = scoreQuestion(ref.question, answers[ref.key], exam, ref.key);
    questions[ref.key] = s;
    const part = parts[ref.partIndex]!;
    if (s.status === "ungraded") part.ungradedMax += s.max;
    else {
      part.points += s.points;
      part.max += s.max;
    }
  }
  for (const p of parts) {
    p.points = round(p.points);
    p.max = round(p.max);
    p.ungradedMax = round(p.ungradedMax);
  }
  return {
    points: round(parts.reduce((sum, p) => sum + p.points, 0)),
    max: round(parts.reduce((sum, p) => sum + p.max, 0)),
    ungradedMax: round(parts.reduce((sum, p) => sum + p.ungradedMax, 0)),
    parts,
    questions,
  };
}

/** Whether a question belongs in the "Câu sai" filter: graded and not fully correct (wrong, partial or unanswered). */
export function isWrong(score: QuestionScore | undefined): boolean {
  return (
    score !== undefined && (score.status === "wrong" || score.status === "partial" || score.status === "unanswered")
  );
}

/** Rounds away binary noise (0.1 + 0.25 = 0.35, not 0.35000000000000003). */
export function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
