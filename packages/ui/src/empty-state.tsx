import type { ReactNode } from "react";

import { cn } from "./cn.js";
import { CircleAlertIcon, InboxIcon } from "./icons.js";
import { emptyStateIllustrations } from "./illustrations.g.js";

/** (#34) Brand drawings: `empty` (an open box with the daisy), `search` (no results), `inbox` (no messages), `offline`. */
export type EmptyStateIllustration = keyof typeof emptyStateIllustrations;

/** `neutral`: nothing here yet. `danger`: it failed to load. */
export type EmptyStateTone = "neutral" | "danger";

export interface EmptyStateProps {
  /** Why it is empty, short ("Chưa có lớp nào"). */
  title: ReactNode;
  /** What to do next, one sentence. */
  body?: ReactNode;
  /** Replaces the default glyph (an inbox, or an alert for `danger`). */
  icon?: ReactNode;
  /** The next step: one or two Buttons ("Tạo lớp", "Thử lại"). */
  action?: ReactNode;
  tone?: EmptyStateTone;
  /** A brand drawing instead of the icon tile; `icon` is then ignored. */
  illustration?: EmptyStateIllustration;
  /** Level of the title heading, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
  /** Layout only. */
  className?: string;
}

/**
 * Says why a list or screen is empty and what to do next. With `tone="danger"` it is the load-error state and is
 * announced (`role="alert"`). Spec: docs/components/empty-state.md.
 */
export function EmptyState({
  title,
  body,
  icon,
  action,
  tone = "neutral",
  illustration,
  headingLevel = 2,
  className,
}: EmptyStateProps) {
  const danger = tone === "danger";
  const Heading = `h${headingLevel}` as const;
  return (
    <div
      role={danger ? "alert" : undefined}
      className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}
    >
      {illustration ? (
        <span
          aria-hidden
          className="mb-2 block h-32 w-40 max-w-full [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: emptyStateIllustrations[illustration] }}
        />
      ) : (
      <span
        className={cn(
          "mb-2 grid size-14 place-items-center rounded-lg [&_svg]:size-icon",
          danger ? "bg-danger-soft text-danger" : "bg-paper-shade text-ink-soft",
        )}
      >
        {icon ?? (danger ? <CircleAlertIcon aria-hidden /> : <InboxIcon aria-hidden />)}
      </span>
      )}
      <Heading className="text-title text-ink">{title}</Heading>
      {body && <p className="max-w-app text-small text-ink-soft">{body}</p>}
      {action && <div className="mt-3 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
