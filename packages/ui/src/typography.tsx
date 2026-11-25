"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from "react";

import { focusRing, hitPad, transitionColors } from "./classes.js";
import { cn } from "./cn.js";
import { CheckIcon, CopyIcon } from "./icons.js";
import { useStrings } from "./theme-provider.js";
import { TOAST_TIMEOUT } from "./toast.js";

/* ============================================================
   Heading
   ============================================================ */

/** The outline level: `<h1>`…`<h6>`. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A step of the type scale for headings. */
export type HeadingSize = "display" | "h1" | "h2" | "h3" | "title";

/** Level → size when `size` is left out: h4–h6 use `title`, so a deep outline never looks like a second h3. */
const levelSize: Record<HeadingLevel, HeadingSize> = { 1: "h1", 2: "h2", 3: "h3", 4: "title", 5: "title", 6: "title" };

const headingSizes: Record<HeadingSize, string> = {
  display: "font-display text-display",
  h1: "font-display text-h1",
  h2: "font-display text-h2",
  h3: "font-display text-h3",
  title: "font-body text-title",
};

export interface HeadingProps extends Omit<ComponentPropsWithRef<"h1">, "children"> {
  children: ReactNode;
  /** The outline level. Pick it from the page structure, then the look with `size`. Default 2. */
  level?: HeadingLevel;
  /** The look, when it differs from the level (an `h2` set at `h3` size in a sidebar). */
  size?: HeadingSize;
}

/** A heading on the type scale. Spec: docs/components/typography.md. */
export function Heading({ children, level = 2, size, className, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <Tag {...rest} className={cn("text-balance text-ink", headingSizes[size ?? levelSize[level]], className)}>
      {children}
    </Tag>
  );
}

/* ============================================================
   Shared by Text and Paragraph
   ============================================================ */

/** A body step of the type scale. */
export type TextSize = "lead" | "body" | "reading" | "label" | "small" | "caption";

/**
 * - `default`: Text inherits the surrounding colour; Paragraph is ink-soft (running text).
 * - `muted`: ink-faint, for secondary text.
 * - `accent`, `success`, `warning`, `danger`: the status colours, AA on every surface.
 */
export type TextTone = "default" | "muted" | "accent" | "success" | "warning" | "danger";

const textSizes: Record<TextSize, string> = {
  lead: "text-lead",
  body: "text-body",
  reading: "text-reading",
  label: "text-label",
  small: "text-small",
  caption: "text-caption",
};

const textTones: Record<Exclude<TextTone, "default">, string> = {
  muted: "text-ink-faint",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/** What `copyable` copies and who hears about it. */
export interface CopyableOptions {
  /** The text to copy, when it differs from what is shown (a full URL behind a short label). */
  text?: string;
  onCopy?: (text: string) => void;
}

function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}

/** The small copy button after copyable text: a copy glyph that turns into a tick for as long as a plain toast. */
function CopyButton({ value, onCopy }: { value: string; onCopy?: (text: string) => void }) {
  const t = useStrings();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), TOAST_TIMEOUT.plain);
    return () => clearTimeout(id);
  }, [copied]);
  const Glyph = copied ? CheckIcon : CopyIcon;
  return (
    <>
      <button
        type="button"
        aria-label={copied ? t.copied : t.copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
          } catch {
            return; // No permission or no clipboard: nothing was copied, so nothing is announced.
          }
          setCopied(true);
          onCopy?.(value);
        }}
        className={cn(
          "relative ms-1 inline-grid size-[1.25em] cursor-pointer place-items-center rounded-sm align-[-0.2em] text-ink-faint hover:text-ink",
          copied && "text-success hover:text-success",
          hitPad,
          transitionColors,
          focusRing,
        )}
      >
        <Glyph aria-hidden className="size-[0.9em]" />
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? t.copied : ""}
      </span>
    </>
  );
}

/* ============================================================
   Text — inline
   ============================================================ */

export interface TextProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  children: ReactNode;
  /** A step of the type scale. Left out, the text takes the size around it. */
  size?: TextSize;
  tone?: TextTone;
  /** Semibold; in the default tone also `ink`. */
  strong?: boolean;
  /** Highlighted (`<mark>`): a search hit, the word being taught. */
  mark?: boolean;
  /** Inline code (`<code>`): monospace on a shaded chip. */
  code?: boolean;
  /** A key to press (`<kbd>`): monospace keycap. */
  kbd?: boolean;
  /** One line, cut with an ellipsis; the full text is the `title`. */
  ellipsis?: boolean;
  /** A copy button after the text. */
  copyable?: boolean | CopyableOptions;
}

/** A run of inline text: tone, weight, mark, code, keycap, one-line ellipsis, copy. Spec: docs/components/typography.md. */
export function Text({
  children,
  size,
  tone = "default",
  strong = false,
  mark = false,
  code = false,
  kbd = false,
  ellipsis = false,
  copyable = false,
  className,
  ...rest
}: TextProps) {
  const Tag = kbd ? "kbd" : code ? "code" : mark ? "mark" : strong ? "strong" : "span";
  const plain = textOf(children);
  const copy = copyable === false ? null : copyable === true ? {} : copyable;
  const text = (
    <Tag
      title={ellipsis ? plain : undefined}
      {...rest}
      className={cn(
        size && textSizes[size],
        tone === "default" ? strong && "text-ink" : textTones[tone],
        strong && "font-semibold",
        mark && "rounded-sm bg-warning-soft px-0.5 text-ink",
        code && "rounded-sm bg-paper-shade px-1 font-mono text-[0.9em] text-ink",
        kbd && "rounded-sm border border-b-2 border-rule-strong bg-paper-card px-1.5 font-mono text-[0.85em] text-ink",
        ellipsis && "inline-block max-w-full truncate align-bottom",
        className,
      )}
    >
      {children}
    </Tag>
  );
  if (!copy) return text;
  return (
    <span className="inline">
      {text}
      <CopyButton value={copy.text ?? plain} onCopy={copy.onCopy} />
    </span>
  );
}

/* ============================================================
   Paragraph — block
   ============================================================ */

export interface ParagraphProps extends Omit<ComponentPropsWithRef<"p">, "children"> {
  children: ReactNode;
  /** Default `body`; `reading` in a long-form column, `lead` under a page title. */
  size?: TextSize;
  tone?: TextTone;
  strong?: boolean;
  /** Clamp to this many lines with an ellipsis. */
  maxLines?: number;
  /** With `maxLines`: a "Xem thêm" / "Thu gọn" toggle, shown only when the text is actually cut. */
  expandable?: boolean;
  /** A copy button after the text. */
  copyable?: boolean | CopyableOptions;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A paragraph on the type scale, with line clamping, expand and copy. Spec: docs/components/typography.md. */
export function Paragraph({
  children,
  size = "body",
  tone = "default",
  strong = false,
  maxLines,
  expandable = false,
  copyable = false,
  className,
  style,
  id,
  ...rest
}: ParagraphProps) {
  const t = useStrings();
  const autoId = useId();
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [cut, setCut] = useState(false);
  const clamped = maxLines !== undefined && !expanded;

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el || !clamped) return;
    const measure = () => setCut(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clamped, children, maxLines]);

  const copy = copyable === false ? null : copyable === true ? {} : copyable;
  const pid = id ?? autoId;
  const showToggle = expandable && maxLines !== undefined && (cut || expanded);
  return (
    <>
      <p
        {...rest}
        id={pid}
        ref={ref}
        style={clamped ? ({ ...style, "--th-clamp": maxLines } as CSSProperties) : style}
        className={cn(
          "text-pretty",
          textSizes[size],
          tone === "default" ? (strong ? "text-ink" : "text-ink-soft") : textTones[tone],
          strong && "font-semibold",
          clamped && "line-clamp-(--th-clamp)",
          className,
        )}
      >
        {children}
        {copy && <CopyButton value={copy.text ?? textOf(children)} onCopy={copy.onCopy} />}
      </p>
      {showToggle && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={pid}
          onClick={() => setExpanded((v) => !v)}
          className={cn(
            "relative cursor-pointer rounded-sm text-label text-accent hover:underline",
            "underline-offset-4",
            hitPad,
            transitionColors,
            focusRing,
          )}
        >
          {expanded ? t.collapse : t.expand}
        </button>
      )}
    </>
  );
}
