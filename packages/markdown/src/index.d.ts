/* Types for @thichhoc-org/markdown. */

export interface MarkdownOptions {
  /** Render one paragraph's content without the surrounding <p> (choices, cells, titles). Default false. */
  inline?: boolean;
  /** Throw MarkdownError on a formula that does not parse instead of showing it as escaped TeX. Default false. */
  strict?: boolean;
  /** Treat a comma between digits in TeX as a decimal comma (2,5 not 2, 5). Default true. */
  decimalComma?: boolean;
  /** Apply the Vietnamese spacing rules (see typeset). Default true. */
  typography?: boolean;
  /** "htmlAndMathml" (default): KaTeX HTML + hidden MathML, needs markdown.css (KaTeX's CSS and fonts).
   *  "mathml": MathML only, drawn natively by browsers — for static pages that ship no KaTeX assets. */
  mathOutput?: MathOutput;
}

export type MathOutput = "htmlAndMathml" | "mathml";

/** Markdown (GitHub tables, lists, emphasis) + $…$ / $$…$$ TeX → sanitised HTML. Raw HTML is escaped. */
export function renderMarkdown(source: string, options?: MarkdownOptions): string;

/** One TeX formula → KaTeX HTML + MathML. */
export function renderMath(tex: string, options?: { display?: boolean; strict?: boolean; decimalComma?: boolean; output?: MathOutput }): string;

/** Whether a URL may be used in href/src: relative, http(s), mailto, tel, or a raster data: image. */
export function isSafeUrl(url: string): boolean;

/** Vietnamese spacing on plain text: no-break space after Câu/Hình/Bảng… before a number, and between a number and its unit. */
export function typeset(text: string): string;

/** A number in Vietnamese notation: decimal comma, narrow no-break space between thousands from 10 000, U+2212 minus. */
export function formatNumber(value: number, options?: { fractionDigits?: number }): string;

/** In TeX source: 2,5 → 2{,}5 so KaTeX sets a decimal comma without a space after it. */
export function decimalCommaTex(tex: string): string;

/** U+00A0 NO-BREAK SPACE. */
export const NBSP: " ";
/** U+202F NARROW NO-BREAK SPACE, the thousands separator. */
export const NNBSP: " ";

/** Thrown in strict mode when a formula does not parse. `tex` is the formula. */
export class MarkdownError extends Error {
  readonly tex: string;
}
