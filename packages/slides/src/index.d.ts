/* Types for @thichhoc-org/slides. See docs/publications/slides.md. */

export type Layout =
  | "title"
  | "agenda"
  | "section"
  | "content"
  | "columns"
  | "image"
  | "figure"
  | "stat"
  | "quote"
  | "math"
  | "code"
  | "table"
  | "exercise"
  | "closing";
export type Theme = "paper" | "teal" | "ink";

/** The deck's front matter. */
export interface DeckMeta {
  /** Required: the PDF title and the title slide's fallback headline. */
  title: string;
  subtitle?: string;
  /** Small line above the title slide's headline. */
  eyebrow?: string;
  author?: string;
  /** Shown as written ("Tháng 11/2026"); a YAML date becomes YYYY-MM-DD. */
  date?: string;
  /** Text in every slide's footer. */
  footer?: string;
  /** Base background of content slides. Default "paper". Teal is per slide only. */
  theme: "paper" | "ink";
  /** Default "vi". */
  lang: string;
  /** Talk length in minutes: the presenter view counts down. */
  duration?: number;
  /** Lines on the closing slide (e-mail, website). */
  contact?: string[];
  /** Print an exercise's answer page. Default true. */
  answers: boolean;
}

export interface Block {
  type: "heading" | "image" | "quote" | "code" | "math" | "table" | "list" | "paragraph";
  lines: string[];
  text: string;
  level?: number;
  ordered?: boolean;
  alt?: string;
  src?: string;
  title?: string;
}

export interface Slide {
  /** 1-based. */
  index: number;
  layout: Layout;
  theme: Theme;
  directives: Partial<Record<"layout" | "theme" | "eyebrow" | "footer" | "chrome", string>>;
  body: string;
  blocks: Block[];
  /** The two columns, split by |||. */
  columns: [string, string] | null;
  /** What follows ???, shown on the next step. */
  answer: string | null;
  /** Speaker notes (Markdown), from a line starting "Note:". */
  notes: string;
  source: string;
}

export interface Deck {
  meta: DeckMeta;
  slides: Slide[];
}

export const LAYOUTS: Layout[];
export const THEMES: Theme[];
/** The background each layout is designed on; others follow the deck's theme. */
export const LAYOUT_THEME: Partial<Record<Layout, Theme>>;

export class DeckError extends Error {
  readonly problems: string[];
}

/** Parse a Markdown deck (front matter + one --- per slide). Throws DeckError listing every problem. */
export function parseDeck(text: string, where?: string): Deck;
/** Top-level blocks of a Markdown fragment. */
export function blocksOf(markdown: string): Block[];

export interface DocumentOptions {
  /** "screen": every slide + the runtime; "print": static, one page per slide. Default "print". */
  mode?: "screen" | "print";
  /** Keep one slide (1-based). */
  only?: number;
  /** With `only`: 0 hides the answer; default shows the final state. */
  step?: number;
  /** Print an exercise's answer page. Default deck.meta.answers. */
  answers?: boolean;
  /** Extra markup for <head> (screen mode: fonts and KaTeX). */
  head?: string;
}
/** The deck as one HTML document. */
export function deckDocument(deck: Deck, options?: DocumentOptions): string;
/** One slide's <section>. */
export function slideHtml(slide: Slide, ctx: { meta: DeckMeta; total: number; section: number }, state?: { step?: number; idPrefix?: string }): string;
export function slidesHtml(deck: Deck, options?: { steps?: "first" | "last" | "each"; only?: number; answers?: boolean }): string[];
/** theme.css (geometry, the ink palette) + slides.css. */
export function deckCss(): string;
/** Relative files (images) the deck links. */
export function linkedFiles(deck: Deck): string[];

/** Projection scale against the UI type scale at 1920 px wide (body 16 → 40 px). */
export const PROJECTION: number;
/** Smallest text on a slide, px at 1920 × 1080. */
export const MIN_TEXT_PX: number;
export function geometry(): {
  mm: { width: number; height: number; safe: [number, number, number, number] };
  css: { width: number; height: number };
  raster: { width: number; height: number };
  density: number;
  k: number;
};
export function themeCss(): string;
export function themeColours(): Record<Theme, { bg: string; card: string; fg: string; soft: string; faint: string; accent: string }>;
/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number;

/** Read and parse a deck file; baseDir is its directory (images resolve from there). */
export function loadDeck(file: string): { deck: Deck; baseDir: string };

export interface Exporter {
  /** The deck as a PDF via @thichhoc-org/print. Rejects (PrintError) when a slide overflows, text is under 28 px, a file is missing. */
  pdf(
    deck: Deck,
    options?: { baseDir?: string; answers?: boolean; date?: Date; keywords?: string[]; subject?: string },
  ): Promise<{ pdf: Uint8Array; pages: number; title: string }>;
  /** One slide (1-based) as a 1920 × 1080 PNG. */
  png(deck: Deck, index: number, options?: { baseDir?: string; step?: number }): Promise<Uint8Array>;
  close(): Promise<void>;
}
/** Open Chromium once for many exports. */
export function openExporter(): Promise<Exporter>;
export function renderDeckPdf(deck: Deck, options?: Parameters<Exporter["pdf"]>[1]): Promise<{ pdf: Uint8Array; pages: number; title: string }>;
export function renderSlidePngs(deck: Deck, options?: { slides?: number[]; baseDir?: string; step?: number }): Promise<{ index: number; png: Uint8Array }[]>;
/** Write the HTML deck folder (index.html + assets/ + linked files). Returns the files written. */
export function buildDeck(deck: Deck, options: { outDir: string; baseDir?: string }): string[];
/** The base <style> of the screen deck (fonts, tokens, KaTeX, markdown, print base). */
export function screenHead(assets?: string): string;
/** The slide checks, run inside the laid-out page. */
export function inspectSlides(): string[];

/** The PowerPoint / Google Slides template (.pptx bytes), deterministic. */
export function buildPptx(options?: { backgrounds?: { teal: Uint8Array; quote: Uint8Array } }): Promise<Uint8Array>;
