/* @thichhoc-org/book — Markdown chapters + book.yaml → a printed book (interior +
   cover PDFs) and a web reader edition. Node only for the PDFs (Chromium via
   @thichhoc-org/print). See docs/publications/book.md. */
export { BOOK_FORMATS, BookError, bookMargins, coverGeometry, gutterExtra, spineWidth } from "./geometry.js";
export { IsbnError, ean13CheckDigit, ean13Modules, ean13Svg, formatIsbn, parseIsbn } from "./ean13.js";
export { LABELS } from "./labels.js";
export { loadBook, parseBook, indexLetter } from "./parse.js";
export { interiorHtml, indexGroups, pageRanges, regions } from "./html.js";
export { blankPages, blanksNeeded, pageTexts } from "./pages.js";
export { coverHtml } from "./cover.js";
export { BOOK_CSS, interiorOptions, renderBook, renderCover, renderInterior } from "./render.js";
export { readerHtml, readerDocument } from "./reader.js";
