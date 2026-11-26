"use client";

import { isSafeUrl, formatNumber } from "@thichhoc-org/markdown";
import { Button, cn } from "@thichhoc-org/ui";
import { Flag } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { ChoiceList } from "./choice-list.js";
import type { QuestionScore } from "./logic/scoring.js";
import type { Answer, Figure, Question, TrueFalseAnswer } from "./logic/types.js";
import { Mark, type MarkTone } from "./mark.js";
import { ExamMarkdown } from "./markdown.js";
import { fill, useExamStrings, type ExamStrings } from "./strings.js";
import { TrueFalseList } from "./true-false.js";
import { EssayField, ShortAnswerField } from "./text-answers.js";

export interface QuestionViewProps {
  question: Question;
  /** Label for accessible names and the heading's meaning: "Câu 3", or "PHẦN II, câu 1" when parts restart numbering. */
  label?: string;
  answer?: Answer | undefined;
  /** The new answer, or `null` when it was cleared (an emptied field). */
  onAnswer?: (answer: Answer | null) => void;
  /** Answers shown but not changeable. */
  readOnly?: boolean;
  /** Marks and the key (review mode, or a checked practice question). Needs `score`. */
  reveal?: boolean;
  score?: QuestionScore | undefined;
  /** Practice: shows "Kiểm tra" while not yet revealed. */
  onCheck?: () => void;
  /** Practice and review: the "Xem lời giải" toggle. Review shows the solution open by default. */
  solution?: "toggle" | "open" | "hidden";
  /** Flag toggle, when given. */
  flagged?: boolean;
  onFlagChange?: (flagged: boolean) => void;
  /** Maps a figure's `src` (relative to the exam file) to a URL. Without it, only safe URLs are shown as they are. */
  resolveAsset?: (src: string) => string;
  /** Under an essay field: e.g. the app's photo upload of handwritten work. */
  essayExtras?: ReactNode;
  /** DOM id of the card (navigation scrolls to it). */
  id?: string;
  /** Focus moved into the card. */
  onFocusWithin?: () => void;
  /** Layout only. */
  className?: string;
}

function points(t: ExamStrings, value: number): string {
  return fill(t.points, { points: formatNumber(value) });
}

const statusTone: Record<QuestionScore["status"], MarkTone> = {
  correct: "right",
  partial: "partial",
  wrong: "wrong",
  unanswered: "wrong",
  ungraded: "neutral",
};

/** One question as a card: `Câu n.`, stem, figures, the answer area for its type, then feedback and solution. */
export function QuestionView({
  question,
  label,
  answer,
  onAnswer,
  readOnly = false,
  reveal = false,
  score,
  onCheck,
  solution = "hidden",
  flagged,
  onFlagChange,
  resolveAsset,
  essayExtras,
  id,
  onFocusWithin,
  className,
}: QuestionViewProps) {
  const t = useExamStrings();
  const uid = useId();
  const headingId = `${uid}-heading`;
  const name = label ?? fill(t.question, { n: question.n });
  const [solutionOpen, setSolutionOpen] = useState(solution === "open");
  const showSolution = solution === "open" || (solution === "toggle" && solutionOpen);
  const locked = readOnly || reveal;

  const text = (v: string) => onAnswer?.(v.trim() === "" ? null : v);
  let area: ReactNode;
  switch (question.type) {
    case "mcq":
      area = (
        <ChoiceList
          question={question}
          label={name}
          value={typeof answer === "string" ? (answer as typeof question.answer) : undefined}
          onValueChange={(k) => onAnswer?.(k)}
          readOnly={locked}
          reveal={reveal}
        />
      );
      break;
    case "true_false":
      area = (
        <TrueFalseList
          question={question}
          label={name}
          value={typeof answer === "object" ? answer : undefined}
          onValueChange={(v: TrueFalseAnswer) => onAnswer?.(v)}
          readOnly={locked}
          reveal={reveal}
        />
      );
      break;
    case "short_answer":
      area = (
        <ShortAnswerField
          question={question}
          label={name}
          value={typeof answer === "string" ? answer : ""}
          onValueChange={text}
          readOnly={locked}
          reveal={reveal}
          right={score?.status === "correct"}
        />
      );
      break;
    case "essay":
      area = (
        <>
          <EssayField
            question={question}
            label={name}
            value={typeof answer === "string" ? answer : ""}
            onValueChange={text}
            readOnly={locked}
          />
          {essayExtras}
        </>
      );
      break;
  }

  return (
    <article
      id={id}
      aria-labelledby={headingId}
      onFocus={onFocusWithin}
      className={cn(
        "flex min-w-0 scroll-mt-[calc(var(--header-height)+var(--space-gutter))] flex-col gap-4 rounded-lg border border-rule bg-paper-card p-4 text-ink shadow-1 sm:p-6",
        flagged && "relative",
        className,
      )}
    >
      {flagged && (
        // The pollen corner of a flagged question; the "Đã đánh dấu" toggle carries the meaning in words.
        <span
          aria-hidden
          className="pointer-events-none absolute end-0 top-0 size-6 rounded-se-lg bg-pollen [clip-path:polygon(0_0,100%_0,100%_100%)]"
        />
      )}
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <h3 id={headingId} tabIndex={-1} className="font-display text-label font-semibold text-ink outline-none">
          {fill(t.question, { n: question.n })}.
          {label && label !== fill(t.question, { n: question.n }) && <span className="sr-only"> ({label})</span>}
        </h3>
        {question.type === "essay" && question.points !== undefined && !reveal && (
          <span className="text-small text-ink-soft">({points(t, question.points)})</span>
        )}
        {reveal && score && (
          <span className="flex flex-wrap items-center gap-2">
            <Mark tone={statusTone[score.status]}>{t[score.status]}</Mark>
            {score.status !== "ungraded" && (
              <span className="text-small text-ink-soft">
                {fill(t.earned, { points: formatNumber(score.points), max: formatNumber(score.max) })}
                {score.correctStatements !== undefined &&
                  ` · ${fill(t.statementsCorrect, { correct: score.correctStatements, total: score.statementCount ?? 0 })}`}
              </span>
            )}
          </span>
        )}
        {onFlagChange && (
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto"
            leading={<Flag aria-hidden className={cn(flagged && "fill-pollen text-ink")} />}
            aria-pressed={!!flagged}
            aria-label={fill(t.flagLabel, { question: name })}
            onClick={() => onFlagChange(!flagged)}
          >
            {flagged ? t.flagged : t.flag}
          </Button>
        )}
      </header>

      <ExamMarkdown source={question.stem} className="text-body leading-relaxed" />

      {question.type === "essay" && question.subparts && question.subparts.length > 0 && (
        <ol className="flex flex-col gap-2">
          {question.subparts.map((s) => (
            <li key={s.key} className="flex gap-2 text-body">
              <span className="shrink-0 text-label font-semibold">{s.key})</span>
              <span className="min-w-0">
                <ExamMarkdown source={s.text} inline />
                {s.points !== undefined && <span className="text-small text-ink-soft"> ({points(t, s.points)})</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      {question.figures && question.figures.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {question.figures.map((f, i) => (
            <FigureView key={i} figure={f} resolveAsset={resolveAsset} />
          ))}
        </div>
      )}

      {area}

      {(onCheck && !reveal) || solution === "toggle" ? (
        <div className="flex flex-wrap gap-2">
          {onCheck && !reveal && (
            <Button variant="secondary" size="sm" onClick={onCheck}>
              {t.check}
            </Button>
          )}
          {solution === "toggle" && (
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={solutionOpen}
              aria-controls={`${uid}-solution`}
              onClick={() => setSolutionOpen((o) => !o)}
            >
              {solutionOpen ? t.hideSolution : t.showSolution}
            </Button>
          )}
        </div>
      ) : null}

      {showSolution && (
        <section id={`${uid}-solution`} aria-label={t.solution} className="border-s-4 border-accent ps-4">
          <p className="mb-1 font-display text-label font-semibold text-ink">{t.solution}</p>
          {question.solution ? (
            <ExamMarkdown source={question.solution} className="text-body text-ink" />
          ) : (
            <p className="text-small text-ink-soft">{t.noSolution}</p>
          )}
        </section>
      )}
    </article>
  );
}

function FigureView({
  figure,
  resolveAsset,
}: {
  figure: Figure;
  resolveAsset?: ((src: string) => string) | undefined;
}) {
  const resolved = resolveAsset ? resolveAsset(figure.src) : isSafeUrl(figure.src) ? figure.src : null;
  // A figure that fails to load shows its alt text in a box, not a broken-image icon.
  const [failed, setFailed] = useState<string | null>(null);
  const src = resolved !== null && resolved !== failed ? resolved : null;
  const width = Math.min(figure.width ?? 1, figure.placement === "right" ? 0.6 : 1);
  return (
    // The width is the author's share of the text column (data, not a design value).
    <figure className="m-0 flex min-w-0 flex-col gap-1" style={{ width: `${width * 100}%` }}>
      {src ? (
        <img src={src} alt={figure.alt} className="block h-auto w-full" loading="lazy" onError={() => setFailed(src)} />
      ) : (
        <span className="rounded-md border border-rule-strong p-3 text-small text-ink-soft">{figure.alt}</span>
      )}
      {figure.caption && <figcaption className="text-small text-ink-soft">{figure.caption}</figcaption>}
    </figure>
  );
}
