"use client";

import { cn } from "@thichhoc-org/ui";
import { Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  countdown,
  crossedWarning,
  elapsed,
  formatClock,
  minutesLeft,
  type TimerPhase,
  type TimerWarning,
} from "./logic/timer.js";
import { fill, useExamStrings } from "./strings.js";

export interface ExamClockProps {
  /** When the attempt started (epoch ms). The app persists it, so a reload resumes the same clock. */
  startedAt: number;
  /** Count down from this (thi thử). Leave out to count up (luyện tập). */
  durationMs?: number | undefined;
  /** The countdown crossed 10 or 1 minutes left. Called once per threshold. */
  onWarning?: ((minutesLeft: TimerWarning) => void) | undefined;
  /** The countdown reached 0. Called once. */
  onTimeUp?: (() => void) | undefined;
  /** The clock source, for tests and server-synchronised time. Default `Date.now`. */
  now?: (() => number) | undefined;
  /** Layout only. */
  className?: string;
}

const tick = 1000;

/** Re-renders every second and returns the current time from `now`. */
function useNow(now: () => number): number {
  const [value, setValue] = useState(now);
  useEffect(() => {
    setValue(now());
    const timer = setInterval(() => setValue(now()), tick);
    return () => clearInterval(timer);
  }, [now]);
  return value;
}

/**
 * The top bar's clock (docs/exam.md §8–§9): monospace digits; in the last minute `danger` with the words "Còn 1
 * phút". A screen reader hears it only at the warnings and at time up — the digits themselves are a `timer`, which
 * is not live.
 */
export function ExamClock({ startedAt, durationMs, onWarning, onTimeUp, now = Date.now, className }: ExamClockProps) {
  const t = useExamStrings();
  const current = useNow(now);
  const down = durationMs !== undefined;
  const state = down ? countdown(startedAt, durationMs, current) : null;
  const phase: TimerPhase = state?.phase ?? "normal";
  const shown = state ? state.remainingMs : elapsed(startedAt, current);

  const previous = useRef<number | undefined>(undefined);
  const timeUpSent = useRef(false);
  const [announcement, setAnnouncement] = useState("");
  const remaining = state?.remainingMs;
  useEffect(() => {
    if (remaining === undefined) return;
    const crossed = crossedWarning(previous.current, remaining);
    previous.current = remaining;
    if (crossed !== null) {
      setAnnouncement(fill(t.minutesLeft, { minutes: crossed }));
      onWarning?.(crossed);
    }
    if (remaining <= 0 && !timeUpSent.current) {
      timeUpSent.current = true;
      setAnnouncement(t.timeUp);
      onTimeUp?.();
    }
  }, [remaining, onWarning, onTimeUp, t]);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5",
        phase === "final" || phase === "over" ? "text-danger" : phase === "warning" ? "text-warning" : "text-ink",
        className,
      )}
    >
      <Clock aria-hidden className="size-icon-sm shrink-0" />
      <span
        role="timer"
        aria-label={down ? t.timeLeft : t.timeElapsed}
        className="font-mono text-label font-semibold tabular-nums"
      >
        {formatClock(shown, down ? "down" : "up")}
      </span>
      {phase === "final" && (
        <span className="text-small font-semibold">{fill(t.minutesLeft, { minutes: minutesLeft(shown) })}</span>
      )}
      {phase === "over" && <span className="text-small font-semibold">{t.timeUp}</span>}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </span>
  );
}
