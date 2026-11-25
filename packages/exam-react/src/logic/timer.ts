/*
 * The exam clock, as pure functions of the start time and "now" (both epoch ms). The app persists `startedAt`; a
 * reload resumes from it. Rules: docs/exam.md §12.
 */

/** Minutes left at which the countdown warns (and announces), largest first. */
export const TIMER_WARNINGS = [10, 1] as const;
export type TimerWarning = (typeof TIMER_WARNINGS)[number];

const MINUTE = 60_000;

/**
 * - `normal`: more than 10 minutes left.
 * - `warning`: 10 minutes or less.
 * - `final`: the last minute — the clock turns `danger` and reads "Còn 1 phút".
 * - `over`: time is up.
 */
export type TimerPhase = "normal" | "warning" | "final" | "over";

export interface Countdown {
  /** Milliseconds left, never below 0. */
  remainingMs: number;
  phase: TimerPhase;
}

/** The countdown of an exam that started at `startedAt` and lasts `durationMs`. */
export function countdown(startedAt: number, durationMs: number, now: number): Countdown {
  const remainingMs = Math.max(0, startedAt + durationMs - now);
  return { remainingMs, phase: timerPhase(remainingMs) };
}

export function timerPhase(remainingMs: number): TimerPhase {
  if (remainingMs <= 0) return "over";
  if (remainingMs <= MINUTE) return "final";
  if (remainingMs <= 10 * MINUTE) return "warning";
  return "normal";
}

/** Practice mode counts up: milliseconds since `startedAt`, never below 0. */
export function elapsed(startedAt: number, now: number): number {
  return Math.max(0, now - startedAt);
}

/**
 * The warning crossed between two readings of the remaining time (`before` > `after`), or `null`. When one gap
 * crosses both (the tab slept), the smaller one — the more urgent — is returned. A first reading has no `before`
 * and crosses nothing: resuming with 5 minutes left does not announce "Còn 10 phút".
 */
export function crossedWarning(before: number | undefined, after: number): TimerWarning | null {
  if (before === undefined) return null;
  let crossed: TimerWarning | null = null;
  for (const m of TIMER_WARNINGS) {
    if (before > m * MINUTE && after <= m * MINUTE && after > 0) crossed = m;
  }
  return crossed;
}

/**
 * The clock face: `m:ss` under an hour, `h:mm:ss` from an hour. A countdown rounds up (`0:01` until it reaches 0,
 * so it never shows `0:00` with time left); a count-up rounds down.
 */
export function formatClock(ms: number, direction: "down" | "up" = "down"): string {
  const total = Math.max(0, direction === "down" ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Minutes for the spoken / written "Còn n phút" (rounded up). */
export function minutesLeft(remainingMs: number): number {
  return Math.ceil(remainingMs / MINUTE);
}
