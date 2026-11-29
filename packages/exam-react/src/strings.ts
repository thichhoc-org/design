"use client";

import { useTheme, type Locale } from "@thichhoc-org/ui";
import { createContext, useContext } from "react";

/*
 * The built-in strings of the exam UI, per locale — the same pattern as @thichhoc-org/ui's `strings` table, chosen by
 * `<ThemeProvider locale>` and overridable through `ExamView`'s `strings` prop. `{name}` placeholders are filled by
 * `fill()`. The Flutter exam renderer keeps the same keys.
 */

export interface ExamStrings {
  /** "Câu {n}" — the question label. */
  question: string;
  /** Used instead of `question` in labels when a part restarts its numbering: "{part}, câu {n}". */
  questionInPart: string;
  /** Accessible name prefix of a choice: "{question}, phương án {key}". */
  choiceLabel: string;
  /** Accessible name of a statement's Đúng/Sai group: "{question}, ý {key}". */
  statementLabel: string;
  true: string;
  false: string;
  /** Visible label of the short-answer field. */
  shortAnswerField: string;
  /** Accessible name of the short-answer field: "{question}, câu trả lời". */
  shortAnswerLabel: string;
  /** The button that flips the sign of a numeric answer (phone number pads often lack "-"). */
  toggleSign: string;
  /** Hint under a numeric short-answer field. */
  shortAnswerHint: string;
  /** Hint under a text short-answer field: "Tối đa {cells} ký tự". */
  shortAnswerTextHint: string;
  errorCharset: string;
  errorShape: string;
  /** "Tối đa {cells} ký tự." */
  errorLength: string;
  /** Visible label of the essay field. */
  essayField: string;
  /** Accessible name of the essay field: "{question}, bài làm". */
  essayLabel: string;
  /** "{points} điểm" */
  points: string;
  /** Accessible name of the flag toggle: "{question}, đánh dấu để xem lại". */
  flagLabel: string;
  flag: string;
  flagged: string;
  check: string;
  showSolution: string;
  hideSolution: string;
  solution: string;
  noSolution: string;
  /** Review marks. */
  correct: string;
  wrong: string;
  partial: string;
  unanswered: string;
  ungraded: string;
  /** The student's pick in review. */
  yourPick: string;
  /** The correct choice / value in review. */
  correctAnswer: string;
  yourAnswer: string;
  noAnswer: string;
  accepted: string;
  /** "{points}/{max} điểm" */
  earned: string;
  /** "Đúng {correct}/{total} ý" */
  statementsCorrect: string;
  /** Navigator. */
  navigator: string;
  statusAnswered: string;
  statusUnanswered: string;
  statusPartial: string;
  statusFlagged: string;
  legendCurrent: string;
  /** Top bar: "Đã làm {answered}/{total} câu". */
  answeredCount: string;
  timeLeft: string;
  timeElapsed: string;
  /** "Còn {minutes} phút" */
  minutesLeft: string;
  timeUp: string;
  saving: string;
  saved: string;
  saveError: string;
  submit: string;
  submitTitle: string;
  /** "Còn {count} câu chưa trả lời." */
  submitUnanswered: string;
  /** "{count} câu đang đánh dấu để xem lại." */
  submitFlagged: string;
  submitAllAnswered: string;
  /** "Vẫn còn {time}. Nộp rồi thì không sửa được nữa." */
  submitTimeLeft: string;
  submitFinal: string;
  keepWorking: string;
  previous: string;
  next: string;
  score: string;
  scoreByPart: string;
  /** "{points} điểm tự luận chấm sau." */
  ungradedNote: string;
  filterLabel: string;
  filterAll: string;
  /** "Câu sai ({count})" */
  filterWrong: string;
  noWrong: string;
  instructions: string;
  /** "Môn {subject}" */
  subject: string;
  /** "Lớp {grade}" */
  grade: string;
  /** "Thời gian: {minutes} phút" */
  duration: string;
  /** "Mã đề {code}" */
  code: string;
  /** "Năm học {year}" */
  schoolYear: string;
  /** "Ý {key}" — an essay subpart. */
  subpart: string;
}

export const examStrings: Record<Locale, ExamStrings> = {
  vi: {
    question: "Câu {n}",
    questionInPart: "{part}, câu {n}",
    choiceLabel: "{question}, phương án {key}",
    statementLabel: "{question}, ý {key}",
    true: "Đúng",
    false: "Sai",
    shortAnswerField: "Câu trả lời",
    shortAnswerLabel: "{question}, câu trả lời",
    toggleSign: "Đổi dấu",
    shortAnswerHint: "Ví dụ: -2,5",
    shortAnswerTextHint: "Tối đa {cells} ký tự",
    errorCharset: "Chỉ dùng chữ số, dấu trừ (-) và dấu phẩy (,).",
    errorShape: "Chưa đúng dạng số. Ví dụ: -2,5",
    errorLength: "Tối đa {cells} ký tự.",
    essayField: "Bài làm",
    essayLabel: "{question}, bài làm",
    points: "{points} điểm",
    flagLabel: "{question}, đánh dấu để xem lại",
    flag: "Đánh dấu",
    flagged: "Đã đánh dấu",
    check: "Kiểm tra",
    showSolution: "Xem lời giải",
    hideSolution: "Ẩn lời giải",
    solution: "Lời giải",
    noSolution: "Câu này chưa có lời giải.",
    correct: "Đúng",
    wrong: "Sai",
    partial: "Đúng một phần",
    unanswered: "Chưa trả lời",
    ungraded: "Không chấm tự động",
    yourPick: "Bạn chọn",
    correctAnswer: "Đáp án",
    yourAnswer: "Bạn trả lời",
    noAnswer: "(để trống)",
    accepted: "Cũng chấp nhận",
    earned: "{points}/{max} điểm",
    statementsCorrect: "Đúng {correct}/{total} ý",
    navigator: "Danh sách câu",
    statusAnswered: "đã trả lời",
    statusUnanswered: "chưa trả lời",
    statusPartial: "trả lời chưa đủ",
    statusFlagged: "đã đánh dấu",
    legendCurrent: "Đang xem",
    answeredCount: "Đã làm {answered}/{total} câu",
    timeLeft: "Thời gian còn lại",
    timeElapsed: "Thời gian đã làm",
    minutesLeft: "Còn {minutes} phút",
    timeUp: "Hết giờ",
    saving: "Đang lưu…",
    saved: "Đã lưu",
    saveError: "Chưa lưu được",
    submit: "Nộp bài",
    submitTitle: "Nộp bài?",
    submitUnanswered: "Còn {count} câu chưa trả lời.",
    submitFlagged: "{count} câu đang đánh dấu để xem lại.",
    submitAllAnswered: "Bạn đã trả lời tất cả các câu.",
    submitTimeLeft: "Vẫn còn {time}. Nộp rồi thì không sửa được nữa.",
    submitFinal: "Nộp bài",
    keepWorking: "Làm tiếp",
    previous: "Câu trước",
    next: "Câu sau",
    score: "Điểm",
    scoreByPart: "Điểm từng phần",
    ungradedNote: "{points} điểm tự luận chấm sau.",
    filterLabel: "Lọc câu hỏi",
    filterAll: "Tất cả",
    filterWrong: "Câu sai ({count})",
    noWrong: "Không có câu sai.",
    instructions: "Lưu ý",
    subject: "Môn {subject}",
    grade: "Lớp {grade}",
    duration: "Thời gian: {minutes} phút",
    code: "Mã đề {code}",
    schoolYear: "Năm học {year}",
    subpart: "Ý {key}",
  },
  en: {
    question: "Question {n}",
    questionInPart: "{part}, question {n}",
    choiceLabel: "{question}, option {key}",
    statementLabel: "{question}, statement {key}",
    true: "True",
    false: "False",
    shortAnswerField: "Your answer",
    shortAnswerLabel: "{question}, your answer",
    toggleSign: "Toggle sign",
    shortAnswerHint: "For example: -2,5",
    shortAnswerTextHint: "At most {cells} characters",
    errorCharset: "Use digits, a minus sign (-) and a decimal comma (,) only.",
    errorShape: "Not a number yet. For example: -2,5",
    errorLength: "At most {cells} characters.",
    essayField: "Your work",
    essayLabel: "{question}, your work",
    points: "{points} points",
    flagLabel: "{question}, flag for review",
    flag: "Flag",
    flagged: "Flagged",
    check: "Check",
    showSolution: "Show solution",
    hideSolution: "Hide solution",
    solution: "Solution",
    noSolution: "No solution for this question yet.",
    correct: "Correct",
    wrong: "Wrong",
    partial: "Partly correct",
    unanswered: "Not answered",
    ungraded: "Not marked automatically",
    yourPick: "Your pick",
    correctAnswer: "Key",
    yourAnswer: "Your answer",
    noAnswer: "(blank)",
    accepted: "Also accepted",
    earned: "{points}/{max} points",
    statementsCorrect: "{correct}/{total} statements right",
    navigator: "Questions",
    statusAnswered: "answered",
    statusUnanswered: "not answered",
    statusPartial: "partly answered",
    statusFlagged: "flagged",
    legendCurrent: "Current",
    answeredCount: "{answered}/{total} answered",
    timeLeft: "Time left",
    timeElapsed: "Time spent",
    minutesLeft: "{minutes} min left",
    timeUp: "Time is up",
    saving: "Saving…",
    saved: "Saved",
    saveError: "Not saved",
    submit: "Submit",
    submitTitle: "Submit?",
    submitUnanswered: "{count} questions are not answered.",
    submitFlagged: "{count} questions are flagged for review.",
    submitAllAnswered: "You answered every question.",
    submitTimeLeft: "{time} left. You cannot change your answers after submitting.",
    submitFinal: "Submit",
    keepWorking: "Keep working",
    previous: "Previous",
    next: "Next",
    score: "Score",
    scoreByPart: "Score by part",
    ungradedNote: "{points} essay points are marked later.",
    filterLabel: "Filter questions",
    filterAll: "All",
    filterWrong: "Wrong ({count})",
    noWrong: "No wrong answers.",
    instructions: "Instructions",
    subject: "{subject}",
    grade: "Grade {grade}",
    duration: "Time: {minutes} minutes",
    code: "Code {code}",
    schoolYear: "School year {year}",
    subpart: "Part {key}",
  },
};

/** Fills `{name}` placeholders: `fill("Câu {n}", { n: 3 })` → "Câu 3". Unknown names stay as written. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
}

/** Overrides set by an enclosing `ExamView strings={…}`, so every piece inside it uses them. */
export const ExamStringsContext = createContext<Partial<ExamStrings> | undefined>(undefined);

/** The exam strings for the nearest ThemeProvider's locale, with the enclosing ExamView's and `overrides` merged over. */
export function useExamStrings(overrides?: Partial<ExamStrings>): ExamStrings {
  const { locale } = useTheme();
  const inherited = useContext(ExamStringsContext);
  const base = examStrings[locale];
  return inherited || overrides ? { ...base, ...inherited, ...overrides } : base;
}
