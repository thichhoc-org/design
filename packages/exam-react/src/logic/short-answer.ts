import type { AnswerFormat, ShortAnswerQuestion } from "./types.js";

/** Cells on the 2025 answer sheet when `answerFormat.cells` is not given. */
export const DEFAULT_CELLS = 4;

/** The format with its defaults filled in. */
export function resolveFormat(format: AnswerFormat | undefined): Required<AnswerFormat> {
  return { cells: format?.cells ?? DEFAULT_CELLS, charset: format?.charset ?? "number" };
}

/**
 * The canonical form of a short answer, used for validation and matching (docs/exam.md §11):
 *
 * - every charset: Unicode NFC, trimmed;
 * - `number`: all whitespace removed; U+2212 minus, U+2013 en dash and U+2010 hyphen become `-`; `.` becomes `,`
 *   (a decimal point typed on an English keyboard is a decimal comma); a leading `+` is dropped;
 * - `text`: runs of whitespace become one space; lower-cased with Vietnamese rules.
 */
export function normalizeShortAnswer(text: string, charset: "number" | "text" = "number"): string {
  const s = text.normalize("NFC").trim();
  if (charset === "text") return s.replace(/\s+/g, " ").toLocaleLowerCase("vi");
  return s.replace(/\s+/g, "").replace(/[−–‐]/g, "-").replace(/\./g, ",").replace(/^\+/, "");
}

/**
 * Why a typed answer does not fit `answerFormat`, or `null` when it fits (or is empty):
 *
 * - `charset`: a `number` answer has a character other than digits, `-` and `,`;
 * - `shape`: it has them, but not as a number (`-` only first, at most one `,`, at least one digit);
 * - `length`: more characters than `cells` (counted after normalising, so `-2.5` is 4).
 */
export type ShortAnswerProblem = "charset" | "shape" | "length";

export function validateShortAnswer(text: string, format?: AnswerFormat): ShortAnswerProblem | null {
  const { cells, charset } = resolveFormat(format);
  const s = normalizeShortAnswer(text, charset);
  if (s === "") return null;
  if (charset === "number") {
    if (!/^[0-9,-]+$/.test(s)) return "charset";
    if (!/^-?\d*(,\d*)?$/.test(s) || !/\d/.test(s)) return "shape";
  }
  return [...s].length > cells ? "length" : null;
}

/** Whether `text` is the key or one of the `accept` alternatives, compared in normalised form. */
export function matchesShortAnswer(question: ShortAnswerQuestion, text: string): boolean {
  if (question.answer === undefined) return false;
  const { charset } = resolveFormat(question.answerFormat);
  const given = normalizeShortAnswer(text, charset);
  if (given === "") return false;
  return [question.answer, ...(question.accept ?? [])].some((k) => normalizeShortAnswer(k, charset) === given);
}
