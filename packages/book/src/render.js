/* ============================================================
   render.js — the parsed book → print-ready PDFs.

   Interior: printSettled() from @thichhoc-org/print. Pass 1 prints with
   no page numbers and reads every id's page back; pass 2 fills the
   contents, index, answer references, margin-note sides, running
   heads and folios; it stops when no element changes page (two
   passes for a book whose page numbers keep their width).
   Cover: one spread, back + spine + front, sized from the interior's
   page count (cover.js).
   ============================================================ */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openPrinter, printSettled } from "@thichhoc-org/print";
import { tokens } from "@thichhoc-org/tokens";
import { bookMargins, coverGeometry } from "./geometry.js";
import { interiorHtml, regions } from "./html.js";
import { blanksNeeded, pageTexts } from "./pages.js";
import { coverHtml, COVER_CSS } from "./cover.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const BOOK_CSS = readFileSync(join(HERE, "book.css"), "utf8");

const mm = (n) => `${+n.toFixed(2)}mm`;

/** The interior's print options for a page count (the inside margin grows with it). */
export function interiorOptions(book, { pages = 0, printReady = false, date } = {}) {
  const { format } = book.config;
  const margin = bookMargins(format, pages);
  const area = tokens.page[format].height - margin[0] - margin[2];
  return {
    format,
    margin,
    duplex: true,
    printReady,
    // Slightly under the page area, so a full-height block never spills a blank page.
    css: `${BOOK_CSS}\n:root { --bk-area-height: ${mm(area - 0.5)}; }\n`,
    baseDir: book.dir,
    title: book.config.title,
    author: book.config.authors.join(", "),
    subject: book.config.subtitle,
    keywords: book.config.keywords,
    lang: book.config.lang ?? "vi",
    header: { right: "{head}" },
    footer: { right: "{folio}" },
    date,
  };
}

/**
 * Print the interior. Returns { pdf, pages, passes, locations }. Pass a
 * `printer` from openPrinter() to reuse one Chromium.
 */
export async function renderInterior(book, { printer, printReady = false, date } = {}) {
  const own = !printer;
  printer ??= await openPrinter();
  const list = regions(book);
  try {
    let pages = 0;
    let blanks = new Set();
    return await printSettled(printer, (found) => {
      if (found) {
        pages = Math.max(...Object.values(found).map((l) => l.page));
        blanks = blanksNeeded(list, found, blanks);
      }
      const ctx = {
        blankBefore: (id) => blanks.has(id),
        target: "print",
        answersShown: book.hasAnswers,
        // Pass 1 prints "00" where a page number goes, so the text it
        // displaces is about as wide as the real number.
        pageOf: (id) => (found ? (found[id]?.page ?? "00") : "00"),
        // Recto (odd) pages have their outside on the right.
        marginSide: (id) => ((found?.[id]?.page ?? 1) % 2 ? "right" : "left"),
      };
      return {
        source: { html: interiorHtml(book, ctx) },
        options: { ...interiorOptions(book, { pages, printReady, date }), pageText: found ? pageTexts(list, found, pages) : { head: [], folio: [] } },
      };
    });
  } finally {
    if (own) await printer.close();
  }
}

/** Print the cover spread for an interior of `pages` pages. Returns { pdf, geometry }. */
export async function renderCover(book, { pages, printer, printReady = true, date } = {}) {
  const own = !printer;
  printer ??= await openPrinter();
  const geometry = coverGeometry(book.config.format, book.config.cover?.pages ?? pages, book.config.cover?.paper);
  try {
    const { pdf } = await printer.print(
      { html: coverHtml(book, geometry) },
      {
        format: { width: geometry.width, height: geometry.height },
        printReady,
        foldMarks: geometry.folds,
        footer: null,
        css: COVER_CSS,
        baseDir: book.dir,
        title: `${book.config.title} — bìa`,
        author: book.config.authors.join(", "),
        lang: book.config.lang ?? "vi",
        outline: false,
        date,
      },
    );
    return { pdf, geometry };
  } finally {
    if (own) await printer.close();
  }
}

/** Interior and cover with one Chromium. */
export async function renderBook(book, { printReady = true, date } = {}) {
  const printer = await openPrinter();
  try {
    const interior = await renderInterior(book, { printer, printReady, date });
    const cover = await renderCover(book, { pages: interior.pages, printer, printReady, date });
    return { interior, cover };
  } finally {
    await printer.close();
  }
}
