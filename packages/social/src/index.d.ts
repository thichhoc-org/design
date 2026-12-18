/* Types for @thichhoc-org/social. */

export type Format = "og" | "post-square" | "post-portrait" | "story" | "reel" | "fb-cover" | "avatar" | "yt-thumb";
export type PieceSet = "cburnett" | "anarcandy" | "horsey" | "california" | "fresca" | "cooke" | "chessnut" | "totoy" | "papercut";
export const PIECE_SETS: PieceSet[];
export type Layout = "tip" | "quote" | "title" | "list" | "announcement" | "collection" | "mark" | "spotlight" | "lesson";
export type Theme = "paper" | "teal" | "ink" | "notebook";

/** One piece of artwork. Text fields accept *emphasis* (drawn in the accent) and
 *  $TeX$ / $$TeX$$ math, set by KaTeX through @thichhoc-org/markdown. */
export interface Spec {
  format: Format;
  layout: Layout;
  /** Default per layout: paper for tip/list/announcement/spotlight/lesson, teal for quote/title/collection/mark. */
  theme?: Theme;
  /** Small uppercase line above the headline, after a pollen bar. */
  eyebrow?: string;
  /** Headline (tip, title, list, announcement), or the tagline under the mark. */
  title?: string;
  /** Paragraphs (blank line between them); the quotation for `quote`. */
  body?: string;
  /** Numbered points for `list` (1–6); short check-marked labels for `collection` (≤ 3). */
  items?: string[];
  /** Number of the first item (carousel slides continue the count); the big numeral of a `lesson` slide. */
  start?: number;
  /** `lesson`: lines of a worked formula, each mixing text and $TeX$ (≤ 6 lines). */
  formula?: string;
  /** `lesson`: a code listing in the mono face (≤ 12 lines). */
  code?: string;
  /** `lesson`: a chess position as FEN, drawn as a board. */
  board?: string;
  /** `lesson`: squares washed yellow, as chess.com shows the move just played, e.g. ["e2", "e4"]. */
  highlight?: string[];
  /** `lesson`: squares washed red, as chess.com marks a square to notice (a king in check). */
  marked?: string[];
  /** `lesson`: orange arrows for moves, e.g. ["a1a8"] (at most 4). */
  arrows?: string[];
  /** `lesson`: show `board` from Black's side. */
  flip?: boolean;
  /** `lesson`: chess piece set for `board` (default "cburnett", the standard look). See PIECE_SETS. */
  pieces?: PieceSet;
  /** Who said it, for `quote`. */
  attribution?: string;
  /** Call to action, drawn as a pill, for `announcement` and `collection`. */
  cta?: string;
  /** `collection`: the count on the pollen sticker, number then unit ("48 đề"). */
  badge?: string;
  /** `collection`: the word printed on the top exam sheet (the subject, "Tin học"). */
  sheet?: string;
  /** Bottom-left line. Defaults to a swipe hint on carousel slides. */
  footer?: string;
  /** Set by expandSpec on carousel slides. */
  slide?: { index: number; total: number };
  /** Carousel: each entry is a slide that overrides the top-level fields. */
  slides?: Partial<Spec>[];
  name?: string;
  /** Keys starting with "$" are comments and flags ($comment, $preview). */
  [comment: `$${string}`]: unknown;
}

/** A validated slide: theme resolved, no `slides`. */
export type Slide = Omit<Spec, "slides"> & { theme: Theme };

export const FORMATS: Format[];
export const LAYOUTS: Layout[];
export const THEMES: Theme[];

export class SpecError extends Error {}
/** Validate one slide and resolve its defaults. Throws SpecError. */
export function validateSpec(spec: unknown, where?: string): Slide;
/** Expand `slides` into numbered slides (one entry without `slides`). */
export function expandSpec(spec: unknown, where?: string): Slide[];
/** Parse a .json spec, or a .md spec with YAML front matter. */
export function parseSpec(text: string, filename?: string): Promise<Record<string, unknown>>;

/** The self-contained HTML document for one slide. */
export function buildHtml(spec: Slide, options?: { fontBase?: string; katexBase?: string; safeOverlay?: boolean }): string;
/** Whether a slide has math, and so carries KaTeX's stylesheet. */
export function hasMath(spec: Slide): boolean;
export function shapeOf(size: { width: number; height: number }): "landscape" | "square" | "portrait" | "tall";
export function scaleOf(size: { width: number; height: number }): number;

export interface Renderer {
  /** PNG at the format's exact size. Rejects when text does not fit, leaves the
   *  safe zone, is below large-text size, or a font failed to load. */
  render(spec: Slide, options?: { safeOverlay?: boolean }): Promise<{ png: Uint8Array; fit: number }>;
  close(): Promise<void>;
}
/** Launch Playwright's Chromium for a batch of renders. */
export function openRenderer(): Promise<Renderer>;
