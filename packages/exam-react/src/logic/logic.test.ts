import { describe, expect, it } from "vitest";

import example from "../../../exam/examples/toan-12-giua-ki-1.json";
import {
  answeredCount,
  answerStatus,
  countdown,
  crossedWarning,
  formatClock,
  isWrong,
  listQuestions,
  matchesShortAnswer,
  maxPoints,
  navigatorGroups,
  normalizeShortAnswer,
  numbersRepeat,
  questionKey,
  scoreExam,
  scoreQuestion,
  stepQuestion,
  submitSummary,
  timerPhase,
  trueFalseShare,
  validateShortAnswer,
  type Answers,
  type Exam,
  type McqQuestion,
  type ShortAnswerQuestion,
  type TrueFalseQuestion,
} from "./index.js";

const exam = example as Exam;
const toan = { subject: "Toán" };
const ly = { subject: "Vật lý" };

const tf: TrueFalseQuestion = {
  n: 1,
  type: "true_false",
  stem: "…",
  statements: [
    { key: "a", text: "" },
    { key: "b", text: "" },
    { key: "c", text: "" },
    { key: "d", text: "" },
  ],
  answer: { a: true, b: true, c: false, d: true },
};

const sa = (over: Partial<ShortAnswerQuestion> = {}): ShortAnswerQuestion => ({
  n: 1,
  type: "short_answer",
  stem: "…",
  answer: "-2,5",
  ...over,
});

describe("keys and status", () => {
  it("keys are part-qualified, listQuestions keeps paper order", () => {
    expect(questionKey(0, 3)).toBe("1-3");
    expect(listQuestions(exam).map((r) => r.key)).toEqual(["1-1", "1-2", "1-3", "1-4", "2-5", "3-6", "4-7"]);
    expect(numbersRepeat(exam)).toBe(false);
    expect(numbersRepeat({ ...exam, parts: [exam.parts[0]!, exam.parts[0]!] })).toBe(true);
  });

  it("a true/false question is answered only when every statement is", () => {
    expect(answerStatus(tf, undefined)).toBe("unanswered");
    expect(answerStatus(tf, {})).toBe("unanswered");
    expect(answerStatus(tf, { a: true })).toBe("partial");
    expect(answerStatus(tf, { a: true, b: false, c: true, d: false })).toBe("answered");
  });

  it("whitespace is no answer; an MCQ key outside the choices is no answer", () => {
    const mcq = exam.parts[0]!.questions[0] as McqQuestion;
    expect(answerStatus(sa(), "  ")).toBe("unanswered");
    expect(answerStatus(mcq, "F")).toBe("unanswered");
    expect(answerStatus(mcq, "B")).toBe("answered");
  });

  it("answeredCount and submitSummary count partial as unanswered", () => {
    const answers: Answers = { "1-1": "B", "2-5": { a: true }, "3-6": "4" };
    expect(answeredCount(exam, answers)).toEqual({ answered: 2, total: 7 });
    expect(submitSummary(exam, answers, ["1-2", "9-9"])).toEqual({ total: 7, answered: 2, unanswered: 5, flagged: 1 });
  });
});

describe("short answers", () => {
  it("normalises decimal point, minus signs, spaces and a leading plus", () => {
    expect(normalizeShortAnswer(" -2.5 ")).toBe("-2,5");
    expect(normalizeShortAnswer("−2,5")).toBe("-2,5");
    expect(normalizeShortAnswer("+1 000")).toBe("1000");
    expect(normalizeShortAnswer("  Hà   Nội ", "text")).toBe("hà nội");
  });

  it("validates against answerFormat", () => {
    expect(validateShortAnswer("")).toBeNull();
    expect(validateShortAnswer("-2,5")).toBeNull();
    expect(validateShortAnswer("-2.5")).toBeNull();
    expect(validateShortAnswer("12,75")).toBe("length");
    expect(validateShortAnswer("1/2")).toBe("charset");
    expect(validateShortAnswer("2-")).toBe("shape");
    expect(validateShortAnswer("1,2,")).toBe("shape");
    expect(validateShortAnswer("-")).toBe("shape");
    expect(validateShortAnswer("12345", { cells: 6 })).toBeNull();
    expect(validateShortAnswer("abcde", { charset: "text" })).toBe("length");
    expect(validateShortAnswer("abc", { charset: "text" })).toBeNull();
  });

  it("matches the key and the accepted alternatives in normalised form", () => {
    const q = exam.parts[2]!.questions[0] as ShortAnswerQuestion;
    expect(matchesShortAnswer(q, "4")).toBe(true);
    expect(matchesShortAnswer(q, "4,0")).toBe(true);
    expect(matchesShortAnswer(q, "4.0")).toBe(true);
    expect(matchesShortAnswer(q, "4,00")).toBe(false);
    expect(matchesShortAnswer(sa(), "−2.5")).toBe(true);
    expect(matchesShortAnswer(sa(), "")).toBe(false);
    expect(matchesShortAnswer(sa({ answer: undefined }), "1")).toBe(false);
  });
});

describe("2025 scoring", () => {
  it("true/false: 0.1 / 0.25 / 0.5 / 1 for 1 / 2 / 3 / 4 right statements", () => {
    expect([0, 1, 2, 3, 4].map((c) => trueFalseShare(c, 4))).toEqual([0, 0.1, 0.25, 0.5, 1]);
    const all = { a: true, b: true, c: false, d: true } as const;
    expect(scoreQuestion(tf, all, toan).points).toBe(1);
    expect(scoreQuestion(tf, { ...all, d: false }, toan)).toMatchObject({
      points: 0.5,
      status: "partial",
      correctStatements: 3,
    });
    expect(scoreQuestion(tf, { a: true, b: true }, toan)).toMatchObject({ points: 0.25, status: "partial" });
    expect(scoreQuestion(tf, { a: true, b: false, c: true, d: false }, toan)).toMatchObject({ points: 0.1 });
    expect(scoreQuestion(tf, { a: false, b: false, c: true, d: false }, toan)).toMatchObject({
      points: 0,
      status: "wrong",
    });
    expect(scoreQuestion(tf, undefined, toan)).toMatchObject({ points: 0, status: "unanswered" });
  });

  it("true/false steps scale with the question's points; other statement counts are proportional", () => {
    expect(scoreQuestion({ ...tf, points: 2 }, { a: true, b: true, c: true, d: false }, toan).points).toBe(0.5);
    expect(trueFalseShare(2, 3)).toBeCloseTo(2 / 3);
    expect(trueFalseShare(3, 3)).toBe(1);
  });

  it("default points: MCQ 0.25, true/false 1, short answer 0.5 in Toán and 0.25 elsewhere", () => {
    const mcq = exam.parts[0]!.questions[0]!;
    expect(maxPoints(mcq, toan)).toBe(0.25);
    expect(maxPoints(tf, toan)).toBe(1);
    expect(maxPoints(sa(), toan)).toBe(0.5);
    expect(maxPoints(sa(), { subject: "TOÁN" })).toBe(0.5);
    expect(maxPoints(sa(), ly)).toBe(0.25);
    expect(maxPoints(sa({ points: 1 }), ly)).toBe(1);
  });

  it("essays and keyless questions are ungraded", () => {
    const essay = exam.parts[3]!.questions[0]!;
    expect(scoreQuestion(essay, "bài làm", toan)).toMatchObject({ status: "ungraded", points: 0, max: 1 });
    expect(scoreQuestion({ ...tf, answer: { a: true } }, { a: true }, toan).status).toBe("ungraded");
  });

  it("scores the reference exam per part and in total", () => {
    const answers: Answers = {
      "1-1": "B", // right
      "1-2": "C", // wrong
      "1-3": "A", // right
      // 1-4 unanswered
      "2-5": { a: true, b: true, c: true, d: true }, // 3 of 4
      "3-6": "4.0", // right via accept
      "4-7": "…",
    };
    const s = scoreExam(exam, answers);
    expect(s.parts.map((p) => [p.points, p.max, p.ungradedMax])).toEqual([
      [0.5, 1, 0],
      [0.5, 1, 0],
      [0.5, 0.5, 0],
      [0, 0, 1],
    ]);
    expect(s).toMatchObject({ points: 1.5, max: 2.5, ungradedMax: 1 });
    expect(s.questions["1-2"]?.status).toBe("wrong");
    expect(s.questions["1-4"]?.status).toBe("unanswered");
    expect(["1-1", "1-2", "1-4", "2-5", "4-7"].map((k) => isWrong(s.questions[k]))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it("sums without binary noise", () => {
    const s = scoreExam(
      { version: 1, title: "", subject: "Toán", parts: [{ label: "P", questions: [tf, { ...tf, n: 2 }] }] },
      { "1-1": { a: true, b: false, c: true, d: false }, "1-2": { a: true, b: true, c: true, d: false } },
    );
    expect(s.points).toBe(0.35); // 0.1 + 0.25
  });
});

describe("navigator", () => {
  it("groups by part with state, flags and current", () => {
    const groups = navigatorGroups(exam, { "1-1": "A", "2-5": { a: true } }, ["1-3"], "1-2");
    expect(groups.map((g) => g.label)).toEqual(["PHẦN I", "PHẦN II", "PHẦN III", "PHẦN IV"]);
    expect(groups[0]!.items.map((i) => [i.n, i.status, i.flagged, i.current])).toEqual([
      [1, "answered", false, false],
      [2, "unanswered", false, true],
      [3, "unanswered", true, false],
      [4, "unanswered", false, false],
    ]);
    expect(groups[1]!.items[0]!.status).toBe("partial");
  });

  it("steps through the paper or a filtered subset", () => {
    expect(stepQuestion(exam, "1-4", 1)).toBe("2-5");
    expect(stepQuestion(exam, "1-1", -1)).toBeNull();
    expect(stepQuestion(exam, "4-7", 1)).toBeNull();
    expect(stepQuestion(exam, "1-2", 1, ["1-2", "3-6"])).toBe("3-6");
  });
});

describe("clock", () => {
  const start = 1_000_000;
  const min = 60_000;
  it("counts down in phases", () => {
    expect(countdown(start, 90 * min, start)).toEqual({ remainingMs: 90 * min, phase: "normal" });
    expect(countdown(start, 90 * min, start + 80 * min).phase).toBe("warning");
    expect(countdown(start, 90 * min, start + 89 * min + 1).phase).toBe("final");
    expect(countdown(start, 90 * min, start + 91 * min)).toEqual({ remainingMs: 0, phase: "over" });
    expect(timerPhase(10 * min + 1)).toBe("normal");
  });

  it("warns once per threshold, the more urgent when both are crossed, never on the first reading", () => {
    expect(crossedWarning(undefined, 5 * min)).toBeNull();
    expect(crossedWarning(10 * min + 1, 10 * min)).toBe(10);
    expect(crossedWarning(10 * min, 10 * min - 1000)).toBeNull();
    expect(crossedWarning(min + 500, min - 500)).toBe(1);
    expect(crossedWarning(20 * min, 30_000)).toBe(1);
    expect(crossedWarning(30_000, 0)).toBeNull();
  });

  it("formats m:ss and h:mm:ss, rounding a countdown up", () => {
    expect(formatClock(90 * min)).toBe("1:30:00");
    expect(formatClock(59 * min + 59_000)).toBe("59:59");
    expect(formatClock(400)).toBe("0:01");
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(61_900, "up")).toBe("1:01");
  });
});
