"use client";

import { Button, Dialog, DialogClose } from "@thichhoc-org/ui";

import type { SubmitSummary } from "./logic/navigator.js";
import { fill, useExamStrings } from "./strings.js";

export interface SubmitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** From `submitSummary(exam, answers, flagged)`. */
  summary: SubmitSummary;
  /** Time left as the clock shows it ("12:30"), when the exam is timed. */
  timeLeft?: string | undefined;
  /** The confirmed submit. */
  onConfirm: () => void;
}

/**
 * "Nộp bài?" (docs/exam.md §8): the unanswered and flagged counts, and with time left a reminder that the answers
 * cannot change afterwards. The primary action submits; "Làm tiếp" returns to the paper.
 */
export function SubmitDialog({ open, onOpenChange, summary, timeLeft, onConfirm }: SubmitDialogProps) {
  const t = useExamStrings();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.submitTitle}
      body={
        <ul className="flex flex-col gap-1">
          <li>
            {summary.unanswered > 0 ? fill(t.submitUnanswered, { count: summary.unanswered }) : t.submitAllAnswered}
          </li>
          {summary.flagged > 0 && <li>{fill(t.submitFlagged, { count: summary.flagged })}</li>}
          {timeLeft && <li>{fill(t.submitTimeLeft, { time: timeLeft })}</li>}
        </ul>
      }
      actions={
        <>
          <DialogClose render={<Button variant="secondary">{t.keepWorking}</Button>} />
          <Button
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            {t.submitFinal}
          </Button>
        </>
      }
    />
  );
}
