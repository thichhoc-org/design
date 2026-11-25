/* ============================================================
   geometry.js — the measurements of a book that depend on it:
   the inside margin (grows with the page count) and the cover
   (two covers + a spine whose width comes from the page count and
   the paper). All in mm, from tokens.page and tokens.print.
   ============================================================ */
import { tokens } from "@thichhoc-org/tokens";

const value = (k) => tokens.print[k].value;

/** Trim sizes a book may use (tokens.page): 17 × 24 cm is the default. */
export const BOOK_FORMATS = ["book", "a5", "a4", "b5"];

export class BookError extends Error {
  /** `where` is "file:line" when the problem is in a source file. */
  constructor(message, where) {
    super(where ? `${where}: ${message}` : message);
    this.name = "BookError";
    this.where = where;
  }
}

/**
 * Extra inside margin for a perfect-bound book of `pages` pages:
 * tokens.print.book-gutter-step for every started 100 pages past the first 100.
 */
export function gutterExtra(pages) {
  return Math.max(0, Math.ceil((pages - 100) / 100)) * value("book-gutter-step");
}

/** The interior margins [top, outside, bottom, inside] of a format, the inside grown for `pages`. */
export function bookMargins(format, pages = 0) {
  const page = tokens.page[format];
  if (!page || !BOOK_FORMATS.includes(format)) throw new BookError(`unknown book format "${format}" — use one of ${BOOK_FORMATS.join(", ")}`);
  const [top, outside, bottom, inside] = page.margin;
  return [top, outside, bottom, +(inside + gutterExtra(pages)).toFixed(2)];
}

/**
 * Spine width in mm: leaves × paper caliper + the cover allowance, rounded
 * up to 0.1 mm. `caliper` is the thickness of ONE LEAF (two pages); printers
 * quote it per sheet of their stock, or as "pages per inch" — 25.4 × 2 / PPI.
 */
export function spineWidth(pages, { caliper = value("paper-caliper"), allowance = value("spine-allowance") } = {}) {
  if (!(pages > 0)) throw new BookError("the spine needs the page count");
  if (!(caliper > 0)) throw new BookError("paper caliper must be a positive thickness in mm");
  const leaves = Math.ceil(pages / 2);
  return Math.ceil((leaves * caliper + allowance) * 10 - 1e-9) / 10;
}

/**
 * The cover of a paperback, laid flat: back cover, spine, front cover. Sizes
 * in mm without bleed (the print engine adds it). `x` positions are from the
 * left trim edge; `folds` are where the spine creases.
 */
export function coverGeometry(format, pages, paper = {}) {
  const page = tokens.page[format];
  if (!page) throw new BookError(`unknown book format "${format}"`);
  const spine = spineWidth(pages, paper);
  const { width, height } = page;
  return {
    format,
    pages,
    spine,
    width: +(2 * width + spine).toFixed(2),
    height,
    panel: { width, height },
    back: { x: 0 },
    spineX: width,
    front: { x: +(width + spine).toFixed(2) },
    folds: [width, +(width + spine).toFixed(2)],
    safe: value("safe"),
    bleed: value("bleed"),
    spineText: spine >= value("spine-text-min"),
  };
}
