"use client";

import { renderMarkdown } from "@thichhoc-org/markdown";
import { cn } from "@thichhoc-org/ui";
import { useMemo } from "react";

/**
 * Layout of the HTML that renderMarkdown() produces (paragraphs, lists, GitHub tables) inside exam text. The math and
 * Vietnamese rules come from `@thichhoc-org/markdown/markdown.css`, which the app imports once.
 */
const prose = cn(
  "min-w-0 break-words",
  "[&_p]:my-0 [&_p+p]:mt-2",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-6",
  "[&_table]:my-2 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse",
  "[&_td]:border [&_td]:border-rule-strong [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-rule-strong [&_th]:px-2 [&_th]:py-1",
  "[&_a]:text-accent [&_a]:underline [&_img]:inline-block [&_img]:max-w-full",
  "[&_code]:font-mono",
);

export interface ExamMarkdownProps {
  /** Markdown + $…$ / $$…$$ TeX from the exam document. */
  source: string;
  /** One paragraph's content without the block wrapper: choices, statements, table cells. */
  inline?: boolean;
  id?: string;
  /** Layout only. */
  className?: string;
}

/**
 * Exam text through @thichhoc-org/markdown: raw HTML escaped, only safe URLs kept, KaTeX with `trust: false` and MathML
 * output for screen readers. The HTML it injects is that renderer's sanitised output and nothing else.
 */
export function ExamMarkdown({ source, inline = false, id, className }: ExamMarkdownProps) {
  const html = useMemo(() => renderMarkdown(source, { inline }), [source, inline]);
  const Tag = inline ? "span" : "div";
  return <Tag id={id} className={cn(prose, className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
