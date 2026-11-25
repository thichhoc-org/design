/* Types for @thichhoc-org/exam. The format is schema/exam.schema.json; the design is docs/exam.md. */
import type { Printer } from "@thichhoc-org/print";

/* ---------- the format ---------- */

export type ChoiceKey = "A" | "B" | "C" | "D" | "E" | "F";
export type StatementKey = "a" | "b" | "c" | "d" | "e" | "f";

export interface Figure {
  /** https URL or a path relative to the exam file. SVG preferred. */
  src: string;
  /** Required: what the figure shows. */
  alt: string;
  caption?: string;
  placement?: "below" | "right";
  /** Share of the text width; "right" figures at most 0.6. */
  width?: number;
}

interface QuestionBase {
  n: number;
  stem: string;
  figures?: Figure[];
  points?: number;
  solution?: string;
}
export interface McqQuestion extends QuestionBase {
  type: "mcq";
  choices: { key: ChoiceKey; text: string }[];
  answer?: ChoiceKey;
}
export interface TrueFalseQuestion extends QuestionBase {
  type: "true_false";
  statements: { key: StatementKey; text: string }[];
  answer?: Partial<Record<StatementKey, boolean>>;
}
export interface ShortAnswerQuestion extends QuestionBase {
  type: "short_answer";
  answer?: string;
  accept?: string[];
  answerFormat?: { cells?: number; charset?: "number" | "text" };
}
export interface EssayQuestion extends QuestionBase {
  type: "essay";
  subparts?: { key: string; text: string; points?: number }[];
  answerLines?: number;
}
export type Question = McqQuestion | TrueFalseQuestion | ShortAnswerQuestion | EssayQuestion;

export interface Part {
  label: string;
  heading?: string;
  note?: string;
  questions: Question[];
}

export type ExamType =
  | "hsg" | "tuyen_sinh_10" | "thi_thu" | "minh_hoa" | "tot_nghiep_thpt" | "giua_ki" | "cuoi_ki" | "kscl" | "on_tap" | "kiem_tra" | "khac";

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
  parts: Part[];
}

/* ---------- validation ---------- */

/** One problem: `path` reads like the JSON, e.g. "parts[0].questions[1] (Câu 2).figures[0]". */
export interface Problem {
  path: string;
  message: string;
}
export class ExamError extends Error {
  readonly problems: Problem[];
}
/** The JSON Schema (2020-12). */
export const schema: object;
export function validateExam(exam: unknown): { valid: boolean; problems: Problem[] };
/** validateExam, throwing ExamError when invalid. */
export function assertExam(exam: unknown, what?: string): Exam;
export function formatProblem(problem: Problem): string;

/* ---------- HTML ---------- */

/** A copy with the schema's defaults filled in. */
export function normalizeExam(exam: Exam): Exam;
/** The key of a question in words: "A", "a) Đúng · b) Sai …", "-2,5"; "" when none. */
export function answerText(question: Question): string;
export interface HtmlOptions {
  mode?: "print" | "screen";
  /** Where a figure is loaded from. */
  src?: (src: string) => string;
  /** The paper comes with an answer sheet (short answers point to it). */
  sheet?: boolean;
  /** Add a Lời giải block after each question. */
  solutions?: boolean;
  /** Collects notes such as questions without a key. */
  warnings?: string[];
}
/** The paper (or, with solutions, the solutions) as an <article>; expects a normalised exam. */
export function paperHtml(exam: Exam, options?: HtmlOptions): string;
/** The answer sheet as a <section>; expects a normalised exam. */
export function sheetHtml(exam: Exam, options?: HtmlOptions & { standalone?: boolean }): string;
/** The key as an <article>; expects a normalised exam. */
export function keyHtml(exam: Exam, options?: HtmlOptions): string;

export interface ExamHtmlOptions {
  /** Only the <article>, for a page that already loads @thichhoc-org/css, examScreenCss() and layoutScript(). */
  fragment?: boolean;
  solutions?: boolean;
  /** Prefix for relative figure paths. */
  assetBase?: string;
  /** "inline" (default) or the URL of @thichhoc-org/css's thichhoc.min.css. */
  stylesheet?: "inline" | string;
  /** Load the brand faces from Google Fonts. Default true. */
  fonts?: boolean;
  theme?: "auto" | "light" | "dark";
}
/** The paper as a static web page (or fragment): @thichhoc-org/css screen styles, MathML maths. */
export function examHtml(exam: Exam, options?: ExamHtmlOptions): string;
/** The static paper's stylesheet, to load after @thichhoc-org/css. */
export function examScreenCss(): string;
/** Sets data-cols (4 / 2 / 1) on every .ex-choices list from measured widths. Runs in a page. */
export function layoutChoices(): number;
/** The static page's script: layoutChoices on load, when fonts arrive and on resize. */
export function layoutScript(): string;

/* ---------- PDF ---------- */

export type Kind = "paper" | "sheet" | "key" | "solutions";
export const KINDS: Kind[];
export interface PdfOptions {
  /** Where relative figure paths are read from (the exam file's folder). */
  baseDir?: string;
  /** An open printer, for batches. */
  printer?: Printer;
  /** Stamp a creation date. Default none: the same input gives the same bytes. */
  date?: Date;
}
export interface ExamPdf {
  pdf: Uint8Array;
  pages: number;
  title: string;
  warnings: string[];
}
export function renderExamPdf(exam: Exam, kind?: Kind, options?: PdfOptions): Promise<ExamPdf>;
export function renderExamPdfs(exam: Exam, kinds?: Kind[], options?: PdfOptions): Promise<Partial<Record<Kind, ExamPdf>>>;

/* ---------- thichhoc-exam-web ---------- */

/** exam-web's ExamCard (src/lib/types.ts), the fields the adapter reads. */
export interface ExamWebCard {
  exam_id: string;
  title?: string | null;
  source_title?: string | null;
  org_header?: string | null;
  org?: string | null;
  subject?: string | null;
  grade?: number | null;
  exam_type?: string | null;
  school_year?: string | null;
  code?: string | null;
  duration?: string | null;
  parts?: unknown;
}
/** exam-web's Question row. */
export interface ExamWebQuestion {
  exam_id?: string;
  n: number;
  label?: string | null;
  type?: "mcq" | "true_false" | "short_answer" | "essay" | null;
  stem?: string | null;
  parts?: (string | { label?: string; text?: string })[] | null;
  choices?: Record<string, string> | null;
  answer?: string | null;
  figures?: { file: string; url?: string; page?: number; bbox?: number[] }[] | null;
  status?: "ok" | "needs_review" | "failed" | null;
  problems?: string[] | null;
  solution?: string | null;
}
export interface FromExamWebOptions {
  title?: string;
  subject?: string;
  issuer?: string;
  figureSrc?: (figure: { file: string; url?: string }, question: ExamWebQuestion) => string | undefined;
  figureAlt?: (figure: { file: string; url?: string }, question: ExamWebQuestion, index: number) => string | undefined;
  /** Keep needs_review questions. Default true. */
  includeReview?: boolean;
}
export function fromExamWeb(card: ExamWebCard, questions: ExamWebQuestion[], options?: FromExamWebOptions): { exam: Exam; warnings: string[] };
/** A đúng/sai key ("ĐSĐS", "a) Đ b) S…", "TFTF") → { a: true, … }, or null. */
export function parseTrueFalse(answer: string, count: number): Partial<Record<StatementKey, boolean>> | null;
