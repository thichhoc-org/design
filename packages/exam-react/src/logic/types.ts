/*
 * The exam format (packages/exam/schema/exam.schema.json) as TypeScript types. The schema is the source of truth;
 * these types follow it field for field and add nothing.
 */

export type ChoiceKey = "A" | "B" | "C" | "D" | "E" | "F";
export type StatementKey = "a" | "b" | "c" | "d" | "e" | "f";
export type QuestionType = "mcq" | "true_false" | "short_answer" | "essay";

export interface Figure {
  /** https URL or a path relative to the exam file. */
  src: string;
  /** Required: what the figure shows. */
  alt: string;
  caption?: string;
  placement?: "below" | "right";
  /** Share of the text width (0–1]. */
  width?: number;
}

interface QuestionBase {
  /** Câu number. Continuous across parts, or restarting at 1 in a part. */
  n: number;
  /** Markdown + TeX. */
  stem: string;
  figures?: readonly Figure[];
  points?: number;
  /** Lời giải, Markdown + TeX. */
  solution?: string;
}

export interface McqQuestion extends QuestionBase {
  type: "mcq";
  choices: readonly { key: ChoiceKey; text: string }[];
  answer?: ChoiceKey;
}

export interface TrueFalseQuestion extends QuestionBase {
  type: "true_false";
  statements: readonly { key: StatementKey; text: string }[];
  /** Statement key → true (Đúng) / false (Sai). */
  answer?: Partial<Record<StatementKey, boolean>>;
}

export interface AnswerFormat {
  /** Character cells on the sheet. Default 4. */
  cells?: number;
  /** `number` = digits, `-`, `,`. Default `number`. */
  charset?: "number" | "text";
}

export interface ShortAnswerQuestion extends QuestionBase {
  type: "short_answer";
  /** The key, written as the student must write it, e.g. "-2,5". */
  answer?: string;
  /** Other accepted answers. */
  accept?: readonly string[];
  answerFormat?: AnswerFormat;
}

export interface EssayQuestion extends QuestionBase {
  type: "essay";
  subparts?: readonly { key: string; text: string; points?: number }[];
  answerLines?: number;
}

export type Question = McqQuestion | TrueFalseQuestion | ShortAnswerQuestion | EssayQuestion;

export interface Part {
  /** "PHẦN I", "PHẦN II"… */
  label: string;
  heading?: string;
  note?: string;
  questions: readonly Question[];
}

export type ExamType =
  | "hsg"
  | "tuyen_sinh_10"
  | "thi_thu"
  | "minh_hoa"
  | "tot_nghiep_thpt"
  | "giua_ki"
  | "cuoi_ki"
  | "kscl"
  | "on_tap"
  | "kiem_tra"
  | "khac";

export interface Exam {
  version: 1;
  id?: string;
  issuer?: string;
  title: string;
  subject: string;
  grade?: number;
  examType?: ExamType;
  schoolYear?: string;
  durationMinutes?: number;
  durationNote?: string;
  code?: string;
  instructions?: string;
  print?: { candidateLine?: boolean; answerSheet?: boolean; duplex?: boolean };
  parts: readonly Part[];
}

/* ---------- Answers: what the app stores, keyed by questionKey() ---------- */

/** MCQ: the chosen key. */
export type McqAnswer = ChoiceKey;
/** True/false: the statements answered so far; a missing key is unanswered (never defaulted). */
export type TrueFalseAnswer = Partial<Record<StatementKey, boolean>>;
/** Short answer and essay: the text as typed. */
export type TextAnswer = string;

export type Answer = McqAnswer | TrueFalseAnswer | TextAnswer;

/** Every answer of one attempt, keyed by `questionKey(partIndex, n)`. A missing key is unanswered. */
export type Answers = Readonly<Record<string, Answer | undefined>>;
