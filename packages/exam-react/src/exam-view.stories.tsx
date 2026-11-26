import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "@thichhoc-org/ui";
import { useState } from "react";

import example from "../../exam/examples/toan-12-giua-ki-1.json";
import { ExamView, type ExamMode, type ExamViewProps, type SaveState } from "./exam-view.js";
import type { Answer, Answers, Exam as ExamDocument } from "./logic/types.js";

/*
 * Every story draws a reference exam from packages/exam/examples/ — the files every renderer must draw correctly.
 * The wrapper plays the app: it owns the answers, "saves" them and switches to review on submit.
 */

const exam = example as ExamDocument;

// Figures sit next to the example files; whatever is there is served by Vite.
const figures = import.meta.glob<string>("../../exam/examples/figures/*", {
  query: "?url",
  import: "default",
  eager: true,
});
const resolveAsset = (src: string) => figures[`../../exam/examples/${src}`] ?? src;

const sample: Answers = {
  "1-1": "B",
  "1-2": "C",
  "1-4": "A",
  "2-5": { a: true, b: true, c: true, d: true },
  "3-6": "4.0",
  "4-7": "a) Tập xác định D = ℝ…",
};

interface AppProps extends Partial<ExamViewProps> {
  initial?: Answers;
  /** Minutes already used when the story opens (exam mode). */
  usedMinutes?: number;
}

function App({ initial = {}, mode = "exam", usedMinutes = 0, ...rest }: AppProps) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [current, setMode] = useState<ExamMode>(mode);
  const [saveState, setSaveState] = useState<SaveState | undefined>(undefined);
  const [startedAt] = useState(() => Date.now() - usedMinutes * 60_000);
  const onAnswer = (key: string, answer: Answer | null) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (answer === null) delete next[key];
      else next[key] = answer;
      return next;
    });
    setSaveState("saving");
    setTimeout(() => setSaveState("saved"), 400);
  };
  return (
    <ExamView
      exam={exam}
      mode={current}
      answers={answers}
      onAnswer={onAnswer}
      onSubmit={() => setMode("review")}
      startedAt={startedAt}
      onTimeWarning={(m) => toast(`Còn ${m} phút`)}
      saveState={saveState}
      resolveAsset={resolveAsset}
      {...rest}
    />
  );
}

const meta = {
  title: "Exam/ExamView",
  component: App,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Thi thử: countdown from 90 minutes, flags, navigator; one question per screen on a phone. */
export const Exam: Story = { args: { mode: "exam", initial: { "1-1": "B", "2-5": { a: true } } } };

/** The last minute: the clock turns danger and reads "Còn 1 phút"; at 0 the attempt is submitted. */
export const LastMinute: Story = { args: { mode: "exam", usedMinutes: 89, initial: sample } };

/** Luyện tập: counts up, "Kiểm tra" per question, "Xem lời giải". The continuous paper on every width. */
export const Practice: Story = { args: { mode: "practice" } };

/** Xem lại: score per part, marks, key and solution; filter "Câu sai". */
export const Review: Story = { args: { mode: "review", initial: sample } };

/** Review with nothing answered: every graded question is in "Câu sai". */
export const ReviewBlank: Story = { args: { mode: "review", initial: {} } };

/** A phone: one question per screen with previous / next; the navigator is a bottom sheet. */
export const Phone: Story = {
  args: { mode: "exam", initial: { "1-1": "B" } },
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

/** One built-in string replaced by the app (`strings` prop); switch the toolbar locale for English. */
export const StringOverride: Story = { args: { mode: "exam", strings: { submit: "Nộp bài ngay" } } };
