/* Types for @thichhoc-org/book. See docs/publications/book.md. */
import type { Location, PrintOptions, Printer } from "@thichhoc-org/print";

/** Trim sizes a book may use (tokens.page). Default "book" (17 × 24 cm). */
export type BookFormat = "book" | "a5" | "a4" | "b5";

/** book.yaml, as parsed. */
export interface BookConfig {
  title: string;
  subtitle?: string;
  series?: string;
  authors: string[];
  lang?: string;
  format?: BookFormat;
  keywords?: string[];
  /** ISBN-13, hyphens allowed; the check digit is verified. */
  isbn?: string;
  publisher?: { name: string; address?: string };
  partner?: string;
  edition?: string;
  copyright?: string;
  rights?: string;
  /** Cataloguing-in-publication lines (copyright page). */
  cataloguing?: string[];
  /** Legal deposit lines (copyright page): registration, decision, deposit. */
  legal?: string[];
  /** Markdown file of the preface. */
  preface?: string;
  prefaceSignature?: string;
  /** Chapters grouped into parts (each part gets an opener) … */
  parts?: { title: string; chapters: string[] }[];
  /** … or a flat list of chapter files. */
  chapters?: string[];
  /** Collect `::: answers` into a back section. Default true. */
  answers?: boolean;
  /** Build an index from {{terms}}. Default true. */
  index?: boolean;
  /** The last page: [role, name] credits and free lines. */
  colophon?: { credits?: [string, string][]; lines?: string[] };
  cover?: {
    /** Markdown for the back cover. */
    blurb?: string;
    price?: string;
    spineAuthor?: string;
    /** Size the spine for this many pages instead of the interior's count. */
    pages?: number;
    /** caliper: mm per leaf (two pages); allowance: mm for the cover board and glue. */
    paper?: { caliper?: number; allowance?: number };
  };
}

export interface Section {
  id: string;
  number: string;
  title: string;
  titleHtml: string;
}

export interface Chapter {
  file: string;
  id: string;
  number: number;
  title: string;
  /** Title in the running head (front matter `short:`). */
  short: string;
  sections: Section[];
  exercises: number;
}

/** A parsed book: config, parts, chapters, ids, index entries. HTML is built per pass. */
export interface Book {
  dir: string;
  config: BookConfig & { format: BookFormat; authors: string[] };
  chapters: Chapter[];
  parts: { id: string | null; title?: string; chapters: Chapter[] }[];
  index: { entry: string; anchor: string; chapter: string }[];
  hasAnswers: boolean;
  hasIndex: boolean;
}

/** What a pass knows: the page of an id ("00" before the first print, null on the web). */
export interface RenderContext {
  target: "print" | "web";
  pageOf(id: string): number | string | null;
  marginSide(id: string): "left" | "right";
  blankBefore?(id: string): boolean;
  answersShown?: boolean;
}

export interface Region {
  id: string;
  side?: "recto" | "verso";
  verso?: string;
  recto?: string;
  folio?: boolean;
  opener?: boolean;
}

export interface CoverGeometry {
  format: BookFormat;
  pages: number;
  spine: number;
  width: number;
  height: number;
  panel: { width: number; height: number };
  back: { x: number };
  spineX: number;
  front: { x: number };
  folds: [number, number];
  safe: number;
  bleed: number;
  spineText: boolean;
}

export class BookError extends Error {
  /** "file:line" when the problem is in a source file. */
  readonly where?: string;
}
export class IsbnError extends Error {}

export const BOOK_FORMATS: BookFormat[];
export const LABELS: Record<string, string | string[]>;
export const BOOK_CSS: string;

/** Read a book directory (or its book.yaml). Throws BookError naming the file and line. */
export function loadBook(path: string): Book;
/** The same from memory: `read(file)` returns a source file's text. */
export function parseBook(config: BookConfig, io: { read(file: string): string; dir?: string }): Book;

/** The interior's HTML for one pass. */
export function interiorHtml(book: Book, ctx: RenderContext): string;
/** The page-starting pieces, in order (for running heads, folios, blank pages). */
export function regions(book: Book): Region[];
/** pageText for @thichhoc-org/print: running head and folio per page. */
export function pageTexts(regions: Region[], locations: Record<string, Location>, pages: number): { head: string[]; folio: string[] };
/** Pages no region covers. */
export function blankPages(regions: Region[], locations: Record<string, Location>, pages: number): number[];
/** Regions that need a blank page before them to start on their side. */
export function blanksNeeded(regions: Region[], locations: Record<string, Location>, used?: Set<string>): Set<string>;
/** "3, 7–9" from page numbers. */
export function pageRanges(pages: (number | string | null)[]): string;
/** Index entries grouped by Vietnamese first letter. */
export function indexGroups(
  entries: Book["index"],
  pageOf: (anchor: string) => number | string | null,
): { letter: string; entries: { entry: string; anchors: string[]; pages: string }[] }[];
export function indexLetter(entry: string): string;

/** Extra inside margin (mm) for a page count. */
export function gutterExtra(pages: number): number;
/** [top, outside, bottom, inside] in mm, the inside grown for the page count. */
export function bookMargins(format: BookFormat, pages?: number): [number, number, number, number];
/** Spine width in mm for a page count and paper. */
export function spineWidth(pages: number, paper?: { caliper?: number; allowance?: number }): number;
export function coverGeometry(format: BookFormat, pages: number, paper?: { caliper?: number; allowance?: number }): CoverGeometry;
export function coverHtml(book: Book, geometry: CoverGeometry): string;

export function ean13CheckDigit(digits12: string): number;
/** Normalise and verify an ISBN-13; returns its 13 digits. */
export function parseIsbn(isbn: string): string;
/** The 95 modules of an EAN-13 symbol ("1" bar, "0" space). */
export function ean13Modules(code: string): string;
/** An EAN-13 barcode as an <svg> sized in mm. */
export function ean13Svg(code: string, options?: { magnification?: number; color?: string; font?: string; title?: string }): string;
export function formatIsbn(isbn: string): string;

/** Print options of the interior for a page count. */
export function interiorOptions(book: Book, options?: { pages?: number; printReady?: boolean; date?: Date }): PrintOptions;
export function renderInterior(
  book: Book,
  options?: { printer?: Printer; printReady?: boolean; date?: Date },
): Promise<{ pdf: Uint8Array; pages: number; passes: number; locations: Record<string, Location>; title: string }>;
export function renderCover(
  book: Book,
  options: { pages: number; printer?: Printer; printReady?: boolean; date?: Date },
): Promise<{ pdf: Uint8Array; geometry: CoverGeometry }>;
export function renderBook(
  book: Book,
  options?: { printReady?: boolean; date?: Date },
): Promise<{ interior: Awaited<ReturnType<typeof renderInterior>>; cover: Awaited<ReturnType<typeof renderCover>> }>;

/** The web edition's HTML (an <article>, no page numbers). */
export function readerHtml(book: Book): string;
/** A standalone page of the web edition; fonts under `${assetBase}fonts/` and `${assetBase}katex/fonts/`. */
export function readerDocument(book: Book, options?: { assetBase?: string; theme?: "light" | "dark" | "auto" }): string;
