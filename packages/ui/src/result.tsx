import type { ReactNode } from "react";

import { cn } from "./cn.js";
import { resultIllustrations } from "./illustrations.g.js";
import { useStrings } from "./theme-provider.js";

/** `forbidden` = 403, `notFound` = 404, `serverError` = 500. Same values as Flutter's `ThResultStatus`. */
export type ResultStatus = "success" | "info" | "warning" | "error" | "forbidden" | "notFound" | "serverError";

export interface ResultProps {
  status?: ResultStatus;
  /** Required except for forbidden / notFound / serverError, which default to the locale's copy. */
  title?: ReactNode;
  /** One or two sentences. forbidden / notFound / serverError default to the locale's copy. */
  body?: ReactNode;
  /** The way on: one primary Button, one secondary. */
  actions?: ReactNode;
  /** Extra content under the actions (a details card). */
  children?: ReactNode;
  /** Replaces the status drawing; `null` hides it. */
  illustration?: ReactNode;
  /** A result is usually the page: h1 by default. */
  headingLevel?: 1 | 2 | 3;
  /** Layout only. */
  className?: string;
}

/**
 * The outcome of a flow, or why a page cannot be shown (403, 404, 500): an illustration, a title, a sentence, the way
 * on. Spec: docs/components/result.md.
 */
export function Result({
  status = "info",
  title,
  body,
  actions,
  children,
  illustration,
  headingLevel = 1,
  className,
}: ResultProps) {
  const t = useStrings();
  const copy: Partial<Record<ResultStatus, [string, string]>> = {
    forbidden: [t.forbiddenTitle, t.forbiddenBody],
    notFound: [t.notFoundTitle, t.notFoundBody],
    serverError: [t.serverErrorTitle, t.serverErrorBody],
  };
  title ??= copy[status]?.[0];
  body ??= copy[status]?.[1];
  const Heading = `h${headingLevel}` as const;
  const alert = status === "error" || status === "serverError";
  return (
    <div
      role={alert ? "alert" : undefined}
      className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center font-body", className)}
    >
      {illustration === undefined ? (
        <span
          aria-hidden
          className="mb-4 block h-40 w-50 max-w-full [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: resultIllustrations[status] }}
        />
      ) : (
        illustration !== null && (
          <span aria-hidden className="mb-4 block">
            {illustration}
          </span>
        )
      )}
      {title && <Heading className="text-h3 text-ink">{title}</Heading>}
      {body && <div className="max-w-app text-body text-ink-soft">{body}</div>}
      {actions && <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>}
      {children && <div className="mt-6 w-full max-w-app text-start">{children}</div>}
    </div>
  );
}
