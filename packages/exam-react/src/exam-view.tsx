"use client";

import { formatNumber } from "@thichhoc-org/markdown";
import { Button, cn, Heading, IconButton, SegmentedControl, Sheet } from "@thichhoc-org/ui";
import { ChevronLeft, ChevronRight, CloudAlert, CloudCheck, LayoutGrid, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { ExamClock } from "./clock.js";
import { navigatorGroups, stepQuestion, submitSummary } from "./logic/navigator.js";
import { answeredCount, listQuestions, numbersRepeat, type QuestionRef } from "./logic/questions.js";
import { isWrong, scoreExam } from "./logic/scoring.js";
import { countdown, formatClock, type TimerWarning } from "./logic/timer.js";
import type { Answer, Answers, Exam } from "./logic/types.js";
import { ExamMarkdown } from "./markdown.js";
import { ExamNavigator } from "./navigator.js";
import { QuestionView } from "./question-view.js";
import { ScoreSummary } from "./score-summary.js";
import { ExamStringsContext, fill, useExamStrings, type ExamStrings } from "./strings.js";
import { SubmitDialog } from "./submit-dialog.js";

/** `practice` luyện tập · `exam` thi thử · `review` xem lại (docs/exam.md §8). */
export type ExamMode = "practice" | "exam" | "review";

/** Why the attempt was submitted: the student confirmed, or the countdown reached 0. */
export interface SubmitDetails {
  reason: "manual" | "timeout";
}

/** What the app reports about saving the answers; shown in the top bar ("Đã lưu"). */
export type SaveState = "saving" | "saved" | "error";

export interface ExamViewProps {
  /** One exam document in the @thichhoc-org/exam format. */
  exam: Exam;
  mode: ExamMode;
  /** Every answer so far, keyed by `questionKey(partIndex, n)`. The app owns and persists them. */
  answers: Answers;
  /** One answer changed (`null`: cleared). Save it; the view shows what `answers` says. */
  onAnswer?: (key: string, answer: Answer | null) => void;
  /** The attempt is handed in: confirmed in the submit dialog, or the time ran out. Switch to `review` when ready. */
  onSubmit?: (details: SubmitDetails) => void;

  /** When the attempt started (epoch ms), persisted by the app. Exam mode counts down from it; practice counts up. */
  startedAt?: number;
  /** Overrides `exam.durationMinutes` for the countdown. */
  durationMinutes?: number;
  /** The countdown crossed 10 or 1 minutes left (announced to screen readers already). */
  onTimeWarning?: (minutesLeft: TimerWarning) => void;
  /** The countdown reached 0. Without it, the view calls `onSubmit({ reason: "timeout" })`. Answers lock either way. */
  onTimeUp?: () => void;
  /** Clock source (tests, server time). Default `Date.now`. */
  now?: () => number;

  /** Flagged question keys (controlled). Leave out to let the view keep them. */
  flagged?: readonly string[];
  onFlagChange?: (key: string, flagged: boolean) => void;
  /** The question in view (controlled). Leave out to let the view keep it. */
  current?: string;
  onCurrentChange?: (key: string) => void;
  /** Practice: questions already checked with "Kiểm tra" (controlled). Leave out to let the view keep them. */
  checked?: readonly string[];
  onCheck?: (key: string) => void;

  /** The app's save state, shown as "Đang lưu…" / "Đã lưu" / "Chưa lưu được". */
  saveState?: SaveState;
  /** Maps a figure's `src` (relative to the exam file) to a URL the browser can load. */
  resolveAsset?: (src: string) => string;
  /** Under each essay field: the app's photo upload, for example. */
  renderEssayExtras?: (ref: QuestionRef) => ReactNode;
  /** Replace single built-in strings. */
  strings?: Partial<ExamStrings>;
  /** Layout only. */
  className?: string;
}

/** A value the parent may control; otherwise kept here. */
function useControllable<T>(value: T | undefined, initial: T): [T, (next: T) => void] {
  const [own, setOwn] = useState(initial);
  return [value ?? own, setOwn];
}

/**
 * The exam on screen: practice, exam and review modes over one exam document (docs/exam.md §5, §8, §9). Fully
 * controlled — answers, persistence and the start time belong to the app, and nothing is fetched.
 */
export function ExamView(props: ExamViewProps) {
  return (
    <ExamStringsContext.Provider value={props.strings}>
      <ExamViewInner {...props} />
    </ExamStringsContext.Provider>
  );
}

function ExamViewInner({
  exam,
  mode,
  answers,
  onAnswer,
  onSubmit,
  startedAt,
  durationMinutes,
  onTimeWarning,
  onTimeUp,
  now = Date.now,
  flagged: flaggedProp,
  onFlagChange,
  current: currentProp,
  onCurrentChange,
  checked: checkedProp,
  onCheck,
  saveState,
  resolveAsset,
  renderEssayExtras,
  className,
}: ExamViewProps) {
  const t = useExamStrings();
  const uid = useId();
  const refs = useMemo(() => listQuestions(exam), [exam]);
  const partInLabels = useMemo(() => numbersRepeat(exam), [exam]);
  const firstKey = refs[0]?.key ?? "";

  const [flaggedList, setFlagged] = useControllable<readonly string[]>(flaggedProp, []);
  const [current, setCurrentOwn] = useControllable<string>(currentProp, firstKey);
  const [checkedList, setChecked] = useControllable<readonly string[]>(checkedProp, []);
  const flagged = useMemo(() => new Set(flaggedList), [flaggedList]);
  const checked = useMemo(() => new Set(checkedList), [checkedList]);

  const [filter, setFilter] = useState<"all" | "wrong">("all");
  const [navOpen, setNavOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);

  const review = mode === "review";
  const durationMs = mode === "exam" ? (durationMinutes ?? exam.durationMinutes ?? 0) * 60_000 || undefined : undefined;
  const score = useMemo(() => scoreExam(exam, answers), [exam, answers]);
  const counts = answeredCount(exam, answers);
  const domId = (key: string) => `${uid}-q-${key}`;
  const labelOf = (ref: QuestionRef) =>
    partInLabels
      ? fill(t.questionInPart, { part: exam.parts[ref.partIndex]?.label ?? "", n: ref.question.n })
      : fill(t.question, { n: ref.question.n });

  // Review filter: "Câu sai" keeps the graded questions that are not fully correct.
  const wrongKeys = useMemo(() => refs.filter((r) => isWrong(score.questions[r.key])).map((r) => r.key), [refs, score]);
  const visibleKeys = review && filter === "wrong" ? wrongKeys : refs.map((r) => r.key);
  const visible = new Set(visibleKeys);

  // Navigation: move `current`, then scroll the card into view and focus its heading once it is rendered (on a
  // phone in exam mode it only appears after the change).
  const pendingFocus = useRef<string | null>(null);
  const setCurrent = useCallback(
    (key: string) => {
      setCurrentOwn(key);
      onCurrentChange?.(key);
    },
    [setCurrentOwn, onCurrentChange],
  );
  const navigate = (key: string) => {
    pendingFocus.current = key;
    setNavOpen(false);
    setCurrent(key);
  };
  useEffect(() => {
    const key = pendingFocus.current;
    if (key === null || key !== current) return;
    pendingFocus.current = null;
    const card = document.getElementById(domId(key));
    card?.scrollIntoView?.({ block: "start" });
    card?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
  });

  const toggleFlag = (key: string, on: boolean) => {
    setFlagged(on ? [...flaggedList, key] : flaggedList.filter((k) => k !== key));
    onFlagChange?.(key, on);
  };
  const check = (key: string) => {
    setChecked([...checkedList, key]);
    onCheck?.(key);
  };
  const handleTimeUp = useCallback(() => {
    setTimeUp(true);
    setSubmitOpen(false);
    if (onTimeUp) onTimeUp();
    else onSubmit?.({ reason: "timeout" });
  }, [onTimeUp, onSubmit]);

  const oneAtATime = mode === "exam";
  const groups = navigatorGroups(exam, answers, flaggedList, current);
  const navigator = (
    <ExamNavigator
      groups={groups}
      onNavigate={navigate}
      scores={review ? score.questions : undefined}
      visible={review ? visible : undefined}
      partInLabels={partInLabels}
    />
  );
  const timeLeft =
    submitOpen && durationMs !== undefined && startedAt !== undefined
      ? formatClock(countdown(startedAt, durationMs, now()).remainingMs)
      : undefined;
  const step = (dir: -1 | 1) => stepQuestion(exam, current, dir, visibleKeys);
  const prev = step(-1);
  const next = step(1);
  const position = visibleKeys.indexOf(current) + 1;
  const canSubmit = !review && onSubmit !== undefined && !timeUp;

  return (
    <div className={cn("flex min-w-0 flex-col bg-paper font-body text-ink", className)}>
      {/* ---------- Top bar ---------- */}
      <div className="sticky top-0 z-10 border-b border-rule bg-paper">
        <div className="mx-auto flex min-h-header-height w-full max-w-page flex-wrap items-center gap-x-3 gap-y-1 px-gutter sm:gap-x-4 py-2 sm:px-gutter-wide">
          <p className="min-w-0 flex-1 truncate font-display text-label font-semibold">{exam.title}</p>
          {!review && startedAt !== undefined && (mode === "exam" ? durationMs !== undefined : true) && (
            <ExamClock
              startedAt={startedAt}
              durationMs={durationMs}
              onWarning={onTimeWarning}
              onTimeUp={handleTimeUp}
              now={now}
            />
          )}
          {!review && (
            <span className="text-label tabular-nums text-ink-soft">
              <span aria-hidden>
                {counts.answered}/{counts.total}
              </span>
              <span className="sr-only">{fill(t.answeredCount, counts)}</span>
            </span>
          )}
          {review && (
            <span className="text-label font-semibold tabular-nums">
              {t.score}: {formatNumber(score.points)}/{formatNumber(score.max)}
            </span>
          )}
          {!review && saveState && <SaveIndicator state={saveState} t={t} />}
          <IconButton
            variant="secondary"
            size="sm"
            className="lg:hidden"
            icon={<LayoutGrid />}
            label={t.navigator}
            onClick={() => setNavOpen(true)}
          />
          {canSubmit && (
            <Button size="sm" onClick={() => setSubmitOpen(true)}>
              {t.submit}
            </Button>
          )}
        </div>
      </div>

      {/* ---------- Paper + navigator column ---------- */}
      <div className="mx-auto w-full max-w-page px-gutter py-6 sm:px-gutter-wide lg:grid lg:grid-cols-[minmax(0,1fr)_var(--nav-width)] lg:gap-8">
        <main className="mx-auto flex w-full max-w-reader min-w-0 flex-col gap-6 lg:mx-0 lg:justify-self-center">
          {/* The paper's title block (docs/exam.md §1), centred. The lockup is the app bar's, not the paper's. */}
          <header
            className={cn(
              "flex flex-col items-center gap-1 border-b-2 border-accent pb-5 text-center",
              oneAtATime && current !== firstKey && "max-lg:hidden",
            )}
          >
            <p className="text-small font-semibold tracking-wide text-accent uppercase">
              {[
                exam.issuer,
                fill(t.subject, { subject: exam.subject }),
                exam.grade !== undefined ? fill(t.grade, { grade: exam.grade }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <Heading level={1} size="h3" className="text-balance uppercase">
              {exam.title}
            </Heading>
            <p className="text-small text-ink-soft">
              {[
                exam.schoolYear ? fill(t.schoolYear, { year: exam.schoolYear.replace(/\s*[-–]\s*/, " – ") }) : null,
                exam.durationMinutes !== undefined ? fill(t.duration, { minutes: exam.durationMinutes }) : null,
                exam.code ? fill(t.code, { code: exam.code }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </header>

          {exam.instructions && (
            <details
              open
              className={cn(
                "rounded-lg border border-rule-strong px-4 py-3",
                oneAtATime && current !== firstKey && "max-lg:hidden",
              )}
            >
              <summary className="cursor-pointer text-label font-semibold">{t.instructions}</summary>
              <ExamMarkdown source={exam.instructions} className="mt-2 text-body" />
            </details>
          )}

          {review && (
            <>
              <ScoreSummary exam={exam} score={score} />
              <SegmentedControl
                label={t.filterLabel}
                value={filter}
                onValueChange={(v) => setFilter(v)}
                options={[
                  { value: "all", label: t.filterAll },
                  { value: "wrong", label: fill(t.filterWrong, { count: wrongKeys.length }) },
                ]}
              />
              {filter === "wrong" && wrongKeys.length === 0 && <p className="text-body text-ink-soft">{t.noWrong}</p>}
            </>
          )}

          {exam.parts.map((part, partIndex) => {
            const partRefs = refs.filter((r) => r.partIndex === partIndex && visible.has(r.key));
            if (partRefs.length === 0) return null;
            const hasCurrent = partRefs.some((r) => r.key === current);
            return (
              <section
                key={partIndex}
                aria-labelledby={`${uid}-part-${partIndex}`}
                className={cn("flex flex-col gap-4", oneAtATime && !hasCurrent && "max-lg:hidden")}
              >
                <div className="flex flex-col gap-1 border-s-4 border-accent ps-3">
                  <h2 id={`${uid}-part-${partIndex}`} className="font-display text-title text-ink">
                    <span className="uppercase">{part.label}.</span> {part.heading}
                  </h2>
                  {part.note && <ExamMarkdown source={part.note} className="text-small text-ink-soft italic" />}
                </div>
                {partRefs.map((ref) => {
                  const key = ref.key;
                  const isChecked = mode === "practice" && checked.has(key);
                  const reveal = review || isChecked;
                  return (
                    <QuestionView
                      key={key}
                      id={domId(key)}
                      question={ref.question}
                      label={labelOf(ref)}
                      answer={answers[key]}
                      onAnswer={(a) => onAnswer?.(key, a)}
                      readOnly={review || timeUp}
                      reveal={reveal}
                      score={score.questions[key]}
                      onCheck={mode === "practice" && ref.question.type !== "essay" ? () => check(key) : undefined}
                      solution={review ? "open" : mode === "practice" ? "toggle" : "hidden"}
                      flagged={review ? undefined : flagged.has(key)}
                      onFlagChange={review ? undefined : (on) => toggleFlag(key, on)}
                      resolveAsset={resolveAsset}
                      essayExtras={ref.question.type === "essay" ? renderEssayExtras?.(ref) : undefined}
                      onFocusWithin={() => {
                        if (key !== current) setCurrent(key);
                      }}
                      className={cn(oneAtATime && key !== current && "max-lg:hidden")}
                    />
                  );
                })}
              </section>
            );
          })}

          {oneAtATime && (
            <div className="flex items-center justify-between gap-2 lg:hidden">
              <Button
                variant="secondary"
                disabled={prev === null}
                leading={<ChevronLeft aria-hidden />}
                onClick={() => prev && navigate(prev)}
              >
                {t.previous}
              </Button>
              <span className="text-label text-ink-soft tabular-nums">
                {position}/{visibleKeys.length}
              </span>
              <Button
                variant="secondary"
                disabled={next === null}
                trailing={<ChevronRight aria-hidden />}
                onClick={() => next && navigate(next)}
              >
                {t.next}
              </Button>
            </div>
          )}

          {canSubmit && (
            <div className={cn("flex justify-center pt-2", oneAtATime && next !== null && "max-lg:hidden")}>
              <Button variant="secondary" size="lg" onClick={() => setSubmitOpen(true)}>
                {t.submit}
              </Button>
            </div>
          )}
        </main>

        <aside
          aria-label={t.navigator}
          className="sticky top-[calc(var(--header-height)+var(--space-gutter))] hidden max-h-[calc(100dvh-var(--header-height)-2*var(--space-gutter))] self-start overflow-y-auto lg:block"
        >
          {navigator}
        </aside>
      </div>

      <Sheet open={navOpen} onOpenChange={setNavOpen} title={t.navigator}>
        {navigator}
      </Sheet>

      {onSubmit && (
        <SubmitDialog
          open={submitOpen}
          onOpenChange={setSubmitOpen}
          summary={submitSummary(exam, answers, flaggedList)}
          timeLeft={timeLeft}
          onConfirm={() => onSubmit({ reason: "manual" })}
        />
      )}
    </div>
  );
}

function SaveIndicator({ state, t }: { state: SaveState; t: ExamStrings }) {
  const look = {
    saving: { icon: <LoaderCircle aria-hidden className="animate-th-spin" />, text: t.saving, tone: "text-ink-soft" },
    saved: { icon: <CloudCheck aria-hidden />, text: t.saved, tone: "text-ink-soft" },
    error: { icon: <CloudAlert aria-hidden />, text: t.saveError, tone: "text-danger" },
  }[state];
  return (
    <span role="status" className={cn("inline-flex items-center gap-1 text-small [&_svg]:size-icon-sm", look.tone)}>
      {look.icon}
      {look.text}
    </span>
  );
}
