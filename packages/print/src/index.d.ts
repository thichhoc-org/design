/* Types for @thichhoc-org/print. See docs/print.md. */

/** Page formats from @thichhoc-org/tokens `page`. */
export type Format = "a4" | "a5" | "book" | "b5" | "slide";

/** A computed page size in mm (a book cover: back + spine + front). Margin [top, outside, bottom, inside] defaults to none. */
export interface CustomFormat {
  width: number;
  height: number;
  margin?: [number, number, number, number];
}

/** Text for the left/center/right margin boxes. `{page}` and `{pages}` become the page counters; `{name}` becomes that page's entry of `pageText.name`. */
export interface MarginSlots {
  left?: string;
  center?: string;
  right?: string;
}

/** What to print: a body fragment or a full HTML document, or Markdown + $TeX$. A bare string is HTML. */
export type Source = string | { html: string } | { markdown: string };

export interface PageOptions {
  /** Default "a4". */
  format?: Format | CustomFormat;
  /** Override the format's margins, in mm: [top, outside, bottom, inside]. */
  margin?: [number, number, number, number];
  /** Running head. Default none. */
  header?: MarginSlots | null;
  /** Running footer. Default { right: "Trang {page}/{pages}" } (none for slides); null removes it. */
  footer?: MarginSlots | null;
  /** Header/footer on page 1 (e.g. { header: null } under a title block). */
  firstPage?: { header?: MarginSlots | null; footer?: MarginSlots | null };
  /** Double-sided: margins mirror on left-hand pages and left/right slots swap, so `right` is always the outside edge. */
  duplex?: boolean;
  /** Trimmed product: the page grows by tokens.print.bleed on every side, then crop marks, BleedBox and TrimBox are added. */
  printReady?: boolean;
  /** Text that differs per page, for the margin boxes: `{ head: ["", "Chương 1", …] }` makes `{head}` in a header or footer print entry n-1 on page n (nothing past the end). */
  pageText?: Record<string, string[]>;
}

export interface PrintOptions extends PageOptions {
  /** PDF title. Default: the document's <title>, else its first <h1>. Required one way or another. */
  title?: string;
  /** Default "thichhoc.com". */
  author?: string;
  subject?: string;
  keywords?: string[];
  /** Document language (PDF /Lang, <html lang>, Chromium locale). Default: the document's lang, else "vi". */
  lang?: string;
  /** Template CSS, loaded after the base styles. */
  css?: string;
  /** Directory the document's relative URLs (images, figures) are read from. Nothing is ever fetched from the network. */
  baseDir?: string;
  /** Stamp this as CreationDate/ModDate. Default: no dates, so the same input gives the same bytes. */
  date?: Date;
  /** Tagged (accessible) PDF. Default true. */
  tagged?: boolean;
  /** Bookmarks from the headings. Default true. */
  outline?: boolean;
  /** Fail when text falls back to a font outside the brand faces, KaTeX and `fonts`. Default true. */
  checkFonts?: boolean;
  /** The template's own checks, run inside the laid-out page before printing (it must be
   *  self-contained: it is serialised into the page). Each returned string is a problem
   *  and fails the print with PrintError. */
  inspect?: () => string[];
  /** Report where elements landed: a CSS selector (true = "[id]"); matching elements with an id come back in `locations`. */
  locate?: string | true;
  /** Print-ready only: fold marks (a cover's spine edges) at these x positions, in mm from the left trim edge. */
  foldMarks?: number[];
  /** A layout pass evaluated in the page after the fonts load and before the checks and the print
   *  (the document itself runs no script): e.g. choose column counts from measured text widths.
   *  A function (serialised, so it cannot close over variables) or an expression string. */
  prepare?: string | (() => unknown);
  /** Extra font files a template brings, served by the engine and allowed by the font check — for a format
   *  that prescribes its own typeface (an official letter in Times New Roman metrics). Brand documents never need it. */
  fonts?: FontFile[];
}

/** One font file for PrintOptions.fonts. */
export interface FontFile {
  /** CSS font-family name the template's CSS uses. */
  family: string;
  /** Absolute path of a .ttf/.otf/.woff2 file. */
  file: string;
  /** Default 400. */
  weight?: number;
  /** Default "normal". */
  style?: "normal" | "italic";
}

export interface PngOptions extends PrintOptions {
  /** Pixel size of the image, [width, height]. Default: the format's `raster` from tokens.page (slide: 1920 × 1080). */
  raster?: [number, number];
  /** Device pixels per CSS px when the format has no raster. Default 1. */
  scale?: number;
}

export interface PngResult {
  png: Uint8Array;
  width: number;
  height: number;
}

/** Where an element landed: page counted from 1; x and y in mm from the top-left corner of the page area (inside the margins). */
export interface Location {
  page: number;
  x: number;
  y: number;
}

export interface PrintResult {
  pdf: Uint8Array;
  pages: number;
  title: string;
  /** With `locate`: every located element by id. */
  locations?: Record<string, Location>;
}

export interface Printer {
  /** Rejects with PrintError when a file is missing, a font failed, or text fell back to a system font. */
  print(source: Source, options?: PrintOptions): Promise<PrintResult>;
  /** The first page as a PNG: the page box is the viewport (print media), drawn at the format's raster size. */
  png(source: Source, options?: PngOptions): Promise<PngResult>;
  close(): Promise<void>;
}

/** Open Chromium once for a batch of prints. */
export function openPrinter(): Promise<Printer>;
/**
 * Print a document that quotes its own page numbers (TOC, "see page 12", index, running heads that follow
 * the content): print, read the elements' pages back, build again with them, until nothing changes page.
 * `build` gets null on the first pass. Rejects with PrintError when it does not settle in `maxPasses` (4).
 */
export function printSettled(
  printer: Printer,
  build: (locations: Record<string, Location> | null, pass: number) => { source: Source; options?: PrintOptions } | Promise<{ source: Source; options?: PrintOptions }>,
  options?: { maxPasses?: number },
): Promise<PrintResult & { locations: Record<string, Location>; passes: number }>;
/** Open Chromium, print one document, close. */
export function renderPdf(source: Source, options?: PrintOptions): Promise<PrintResult>;

/** Open Chromium, draw the first page of one document as a PNG, close. */
export function renderPng(source: Source, options?: PngOptions): Promise<PngResult>;

/** The full HTML document the engine prints (for tests and debugging). */
export function buildDocument(source: Source, options?: PrintOptions): { html: string; title: string; lang: string };
/** The @page rules for a format and its running heads. */
export function pageCss(options?: PageOptions): string;
/** The page box Chromium lays out, in mm (trim + bleed when print-ready). */
export function pageGeometry(
  format?: Format | CustomFormat,
  options?: Pick<PageOptions, "printReady" | "margin">,
): {
  format: Format | "custom";
  trim: { width: number; height: number };
  bleed: number;
  width: number;
  height: number;
  margin: { top: number; outside: number; bottom: number; inside: number };
};
/** The document title: `title`, else <title>, else the first <h1>. */
export function titleOf(html: string, title?: string): string;

export const FORMATS: Format[];
/** Font families a document may use besides KaTeX's. */
export const FONT_FAMILIES: string[];

export class PrintError extends Error {
  readonly problems: string[];
}
