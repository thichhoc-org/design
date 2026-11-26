# @thichhoc-org/exam-react

The exam on screen for the Next.js apps: practice (luyện tập), exam (thi thử)
and review (xem lại) modes over one document in the
[`@thichhoc-org/exam` format](../exam/schema/exam.schema.json), built on
`@thichhoc-org/ui` and `@thichhoc-org/markdown`. The design is
[docs/exam.md](../../docs/exam.md) §5, §8, §9; the scoring and state rules it
implements are §11–§12.

Domain UI, so it lives beside `@thichhoc-org/ui`, not in it.

## Use it

```css
/* app/globals.css */
@import "tailwindcss";
@import "@thichhoc-org/tokens/tokens.css";
@import "@thichhoc-org/tokens/theme.css";
@import "@thichhoc-org/ui/styles.css";
@import "@thichhoc-org/exam-react/styles.css";
```

```tsx
// app/layout.tsx — once, from JavaScript, so KaTeX's fonts resolve
import "@thichhoc-org/markdown/markdown.css";
```

```tsx
"use client";
import { ExamView, type Answers } from "@thichhoc-org/exam-react";

export function Attempt({ exam, saved, startedAt }: Props) {
  const [answers, setAnswers] = useState<Answers>(saved);
  const [mode, setMode] = useState<"exam" | "review">("exam");
  return (
    <ExamView
      exam={exam}                       // the JSON document, already loaded by the app
      mode={mode}
      answers={answers}
      onAnswer={(key, answer) => {      // save it; null = cleared
        setAnswers((a) => ({ ...a, [key]: answer ?? undefined }));
        void saveAnswer(key, answer);
      }}
      onSubmit={({ reason }) => {       // "manual" | "timeout"
        void submit(reason);
        setMode("review");
      }}
      startedAt={startedAt}             // persisted epoch ms; the countdown resumes from it
      onTimeWarning={(m) => toast(`Còn ${m} phút`)}
      saveState="saved"                 // "saving" | "saved" | "error" → "Đã lưu"
      resolveAsset={(src) => `${cdn}/${exam.id}/${src}`}
    />
  );
}
```

- **Controlled.** The app owns answers, persistence and the start time; the
  components never fetch. Flags, the current question and practice's checked
  questions are optional controlled props (`flagged`/`onFlagChange`,
  `current`/`onCurrentChange`, `checked`/`onCheck`); left out, the view keeps
  them itself.
- **Time up** locks the answers and calls `onTimeUp` if given, else
  `onSubmit({ reason: "timeout" })`.
- **Strings** are Vietnamese by default, English with
  `<ThemeProvider locale="en">`; `strings={{ submit: "Nộp bài ngay" }}`
  replaces single ones (`examStrings` is the table).
- **Pieces** for other layouts: `QuestionView`, `ChoiceList`, `TrueFalseList`,
  `ShortAnswerField`, `EssayField`, `ExamNavigator`, `ExamClock`,
  `SubmitDialog`, `ScoreSummary`, `ExamMarkdown`.
- **Essay photo upload** is the app's: `renderEssayExtras={(ref) => <Upload … />}`.

## Logic without React

`@thichhoc-org/exam-react/logic` (also re-exported from the root) is plain
TypeScript with no React or DOM: the format's types, `questionKey`,
`answerStatus`, `validateShortAnswer`, `matchesShortAnswer`, `scoreExam`
(2025 rules), `navigatorGroups`, `submitSummary`, `countdown`,
`crossedWarning`, `formatClock`. A server can mark an attempt with the same
code; the Flutter renderer mirrors it.

## Develop

```bash
pnpm --filter @thichhoc-org/exam-react storybook   # http://localhost:6107, stories on packages/exam/examples/
pnpm --filter @thichhoc-org/exam-react test        # typecheck + vitest (logic and interaction)
pnpm --filter @thichhoc-org/exam-react build       # tsc → dist/, copies styles.css
```

Tests and Storybook resolve `@thichhoc-org/ui` to its sources, so neither needs
a build first; the build compiles against `@thichhoc-org/ui`'s `dist`.
