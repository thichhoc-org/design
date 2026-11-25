/* ============================================================
   cover.js — the cover of a paperback, laid flat as one spread:

     | back cover | spine | front cover |      + bleed all round

   The spine width comes from the interior's page count and the
   paper (geometry.js); the spine carries the title only when it is
   at least tokens.print.spine-text-min wide. The back cover holds the
   blurb, the price and the ISBN barcode (EAN-13 drawn by ean13.js, at
   100 %, on a white box, bottom right by the spine — where shops look
   for it). Text keeps tokens.print.safe inside the trim and the folds.
   Colours: accent ground with on-accent text (a checked pair), the
   daisy motif in leaf, ink bars on paper-card for the barcode.
   ============================================================ */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { daisySvg, lockupSvg, motifSvg } from "@thichhoc-org/brand";
import { tokens } from "@thichhoc-org/tokens";
import { renderMarkdown } from "@thichhoc-org/markdown";
import { ean13Svg, formatIsbn, parseIsbn } from "./ean13.js";
import { LABELS } from "./labels.js";
import { esc } from "./parse.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const COVER_CSS = readFileSync(join(HERE, "cover.css"), "utf8");

const mm = (n) => `${+n.toFixed(2)}mm`;

/** The cover spread's HTML for a geometry from coverGeometry(). */
export function coverHtml(book, g) {
  const c = book.config;
  const cover = c.cover ?? {};
  const [top, outside, bottom] = tokens.page[g.format].margin;
  const vars = [
    `--cv-panel: ${mm(g.panel.width)}`,
    `--cv-spine: ${mm(g.spine)}`,
    `--cv-top: ${mm(top)}`,
    `--cv-outside: ${mm(outside)}`,
    `--cv-bottom: ${mm(bottom)}`,
    `--cv-safe: ${mm(g.safe)}`,
  ].join("; ");
  const authors = c.authors.map(esc).join(", ");
  const isbn = c.isbn ? parseIsbn(c.isbn) : null;
  const blurb = cover.blurb ? renderMarkdown(cover.blurb, { strict: true }) : "";

  const back = [
    `<section class="cv-back" aria-label="Bìa sau">`,
    `<div class="cv-blurb">${blurb}</div>`,
    `<div class="cv-back-foot">`,
    `<div class="cv-imprint">`,
    lockupSvg({ theme: "dark", height: 64, title: "thichhoc.com", idSuffix: "cover-back" }),
    c.publisher?.name ? `<p>${esc(c.publisher.name)}</p>` : "",
    `</div>`,
    isbn
      ? `<div class="cv-barcode"><p class="cv-isbn">${LABELS.isbn} ${esc(formatIsbn(c.isbn))}</p>${ean13Svg(isbn, { title: `${LABELS.isbn} ${formatIsbn(c.isbn)}` })}${cover.price ? `<p class="cv-price">${esc(cover.price)}</p>` : ""}</div>`
      : "",
    `</div>`,
    `</section>`,
  ];
  const spine = [
    `<section class="cv-spine" aria-label="Gáy sách">`,
    g.spineText
      ? `<p class="cv-spine-text"><span class="cv-spine-title">${esc(c.title)}</span><span class="cv-spine-author">${esc(cover.spineAuthor ?? authors)}</span></p>${daisySvg(64, { idSuffix: "cover-spine", shadow: false })}`
      : "",
    `</section>`,
  ];
  const front = [
    `<section class="cv-front" aria-label="Bìa trước">`,
    `<div class="cv-motif" aria-hidden="true">${motifSvg(724, { color: tokens.color.light.leaf, centre: true, idSuffix: "cover-motif" })}</div>`,
    `<div class="cv-front-text">`,
    c.series ? `<p class="cv-series">${esc(c.series)}</p>` : "",
    `<h1 class="cv-title">${esc(c.title)}</h1>`,
    c.subtitle ? `<p class="cv-subtitle">${esc(c.subtitle)}</p>` : "",
    `</div>`,
    `<div class="cv-front-foot">`,
    `<p class="cv-authors">${authors}</p>`,
    lockupSvg({ theme: "dark", height: 64, title: "thichhoc.com", idSuffix: "cover-front" }),
    `</div>`,
    `</section>`,
  ];
  return `<div class="cv" style="${vars}">\n${back.join("\n")}\n${spine.join("\n")}\n${front.join("\n")}\n</div>`;
}
