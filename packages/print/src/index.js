/* @thichhoc-org/print — paged documents (exams, books, handouts, slides) → PDF.
   Node only: Playwright's Chromium lays out and prints, pdf-lib finishes.
   See docs/print.md. */
export { FORMATS, FONT_FAMILIES, PrintError, buildDocument, pageCss, pageGeometry, titleOf } from "./document.js";
export { openPrinter, printSettled, renderPdf, renderPng } from "./render.js";
