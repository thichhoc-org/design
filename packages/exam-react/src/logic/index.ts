// @thichhoc-org/exam-react/logic — the framework-free half of the exam UI: answer keys, answer status, short-answer
// validation and matching, 2025 scoring, the navigator's state and the clock. No React, no DOM: the Flutter renderer
// mirrors these functions, and docs/exam.md §11–§12 is the text both follow.

export type {
  Answer,
  AnswerFormat,
  Answers,
  ChoiceKey,
  EssayQuestion,
  Exam,
  ExamType,
  Figure,
  McqAnswer,
  McqQuestion,
  Part,
  Question,
  QuestionType,
  ShortAnswerQuestion,
  StatementKey,
  TextAnswer,
  TrueFalseAnswer,
  TrueFalseQuestion,
} from "./types.js";
export {
  answerStatus,
  answeredCount,
  listQuestions,
  numbersRepeat,
  questionKey,
  type AnswerStatus,
  type QuestionRef,
} from "./questions.js";
export {
  DEFAULT_CELLS,
  matchesShortAnswer,
  normalizeShortAnswer,
  resolveFormat,
  validateShortAnswer,
  type ShortAnswerProblem,
} from "./short-answer.js";
export {
  correctStatements,
  hasKey,
  isMathSubject,
  isWrong,
  maxPoints,
  MCQ_POINTS,
  round,
  scoreExam,
  scoreQuestion,
  SHORT_ANSWER_POINTS,
  TRUE_FALSE_POINTS,
  TRUE_FALSE_STEPS,
  trueFalseShare,
  type ExamScore,
  type PartScore,
  type QuestionScore,
  type ScoreStatus,
} from "./scoring.js";
export {
  navigatorGroups,
  stepQuestion,
  submitSummary,
  type NavigatorGroup,
  type NavigatorItem,
  type SubmitSummary,
} from "./navigator.js";
export {
  countdown,
  crossedWarning,
  elapsed,
  formatClock,
  minutesLeft,
  TIMER_WARNINGS,
  timerPhase,
  type Countdown,
  type TimerPhase,
  type TimerWarning,
} from "./timer.js";
