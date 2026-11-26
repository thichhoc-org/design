// @thichhoc-org/exam-react — the exam on screen (docs/exam.md §5, §8, §9), on @thichhoc-org/ui and @thichhoc-org/markdown.
// The framework-free half (scoring, short-answer matching, navigator state, clock) is also published alone as
// "@thichhoc-org/exam-react/logic".

export * from "./logic/index.js";

export { ChoiceList, type ChoiceListProps } from "./choice-list.js";
export { ExamClock, type ExamClockProps } from "./clock.js";
export { ExamView, type ExamMode, type ExamViewProps, type SaveState, type SubmitDetails } from "./exam-view.js";
export { ExamMarkdown, type ExamMarkdownProps } from "./markdown.js";
export { Mark, type MarkTone } from "./mark.js";
export { ExamNavigator, type ExamNavigatorProps } from "./navigator.js";
export { QuestionView, type QuestionViewProps } from "./question-view.js";
export { ScoreSummary, type ScoreSummaryProps } from "./score-summary.js";
export { examStrings, ExamStringsContext, fill, useExamStrings, type ExamStrings } from "./strings.js";
export { SubmitDialog, type SubmitDialogProps } from "./submit-dialog.js";
export { EssayField, ShortAnswerField, type EssayFieldProps, type ShortAnswerFieldProps } from "./text-answers.js";
export { TrueFalseList, type TrueFalseListProps } from "./true-false.js";
