/* ============================================================
   html.js — the parsed book → the interior's HTML, in reading order:

     front   half title · (blank) · title page · copyright page ·
             contents · preface
     body    part openers · chapters (opener, sections, notes)
     back    answers · index · colophon (last page, a verso)

   Every page-starting piece is a REGION: an element with an id and a
   zero-height end marker (<id>-end). After a print pass the regions'
   pages give the running heads and folios (pages.js); blank pages
   are the ones no region covers.

   `ctx` fills what a pass knows: pageOf(id) → the folio, or null on
   the first pass and in the web edition; marginSide(id).
   ============================================================ */
import { lockupSvg } from "@thichhoc-org/brand";
import { BookError } from "./geometry.js";
import { formatIsbn, parseIsbn } from "./ean13.js";
import { LABELS } from "./labels.js";
import { collator, esc, indexLetter } from "./parse.js";

const pg = (page) => `<span class="bk-pg">${page ?? ""}</span>`;
const lines = (list) =>
  [].concat(list ?? []).filter(Boolean).map((l) => {
    // YAML turns "tại: Số 2" into a mapping; say so instead of printing [object Object].
    if (typeof l !== "string" && typeof l !== "number") throw new BookError(`book.yaml: ${JSON.stringify(l)} should be one line of text — quote it`);
    return String(l);
  });
const end = (id) => `<div class="bk-end" id="${id}-end"></div>`;

/* ---------- front matter ---------- */

function halfTitle(book) {
  return `<section class="bk-half-title" id="fm-half">\n<p class="bk-half-title-text">${esc(book.config.title)}</p>\n${end("fm-half")}\n</section>`;
}

function titlePage(book) {
  const c = book.config;
  return [
    `<section class="bk-title-page th-recto" id="fm-title">`,
    `<div class="bk-title-block">`,
    c.series ? `<p class="bk-series">${esc(c.series)}</p>` : "",
    `<p class="bk-title">${esc(c.title)}</p>`,
    c.subtitle ? `<p class="bk-subtitle">${esc(c.subtitle)}</p>` : "",
    `<p class="bk-authors">${book.config.authors.map(esc).join("<br>")}</p>`,
    `</div>`,
    `<div class="bk-publisher">`,
    lockupSvg({ theme: "light", height: 64, title: "thichhoc.com", idSuffix: "title-page" }),
    c.publisher?.name ? `<p>${esc(c.publisher.name)}</p>` : "",
    `</div>`,
    end("fm-title"),
    `</section>`,
  ].join("\n");
}

function copyrightPage(book) {
  const c = book.config;
  let isbn = "";
  if (c.isbn) {
    parseIsbn(c.isbn); // fail early on a typo
    isbn = `<p class="bk-isbn">${LABELS.isbn} ${esc(formatIsbn(c.isbn))}</p>`;
  }
  return [
    `<section class="bk-copyright th-page-break" id="fm-copyright">`,
    `<div class="bk-copyright-block">`,
    c.cataloguing ? `<div class="bk-cip">${lines(c.cataloguing).map((l) => `<p>${esc(l)}</p>`).join("")}</div>` : "",
    c.copyright ? `<p>${esc(c.copyright)}</p>` : "",
    c.rights ? `<p>${esc(c.rights)}</p>` : "",
    c.publisher?.name ? `<p>${esc(c.publisher.name)}${c.publisher.address ? `<br>${esc(c.publisher.address)}` : ""}</p>` : "",
    c.partner ? `<p>${esc(c.partner)}</p>` : "",
    c.edition ? `<p>${esc(c.edition)}</p>` : "",
    isbn,
    lines(c.legal).length ? `<div class="bk-legal">${lines(c.legal).map((l) => `<p>${esc(l)}</p>`).join("")}</div>` : "",
    `</div>`,
    end("fm-copyright"),
    `</section>`,
  ].join("\n");
}

function tocLine(cls, target, labelHtml, titleHtml, ctx) {
  const page = ctx.pageOf(target);
  return `<li class="bk-toc-${cls}"><a href="#${target}">${labelHtml ? `<span class="bk-toc-label">${labelHtml}</span>` : ""}<span class="bk-toc-title">${titleHtml}</span>${ctx.target === "web" ? "" : `<span class="bk-toc-leader" aria-hidden="true"></span><span class="bk-toc-page">${pg(page)}</span>`}</a></li>`;
}

function contents(book, ctx) {
  const items = [];
  if (book.preface) items.push(tocLine("front", "fm-preface", "", LABELS.preface, ctx));
  for (const part of book.parts) {
    if (part.id) items.push(tocLine("part", part.id, esc(part.label), part.titleHtml, ctx));
    for (const ch of part.chapters) {
      items.push(tocLine("chapter", ch.id, `${LABELS.chapter} ${ch.number}`, ch.titleHtml, ctx));
      for (const s of ch.sections) items.push(tocLine("section", s.id, s.number, s.titleHtml, ctx));
    }
  }
  if (book.hasAnswers) items.push(tocLine("back", "bm-answers", "", LABELS.answers, ctx));
  if (book.hasIndex && ctx.target !== "web") items.push(tocLine("back", "bm-index", "", LABELS.index, ctx));
  return `<nav class="bk-toc th-recto" id="fm-toc" aria-labelledby="fm-toc-title">\n<h1 id="fm-toc-title">${LABELS.contents}</h1>\n<ol>\n${items.join("\n")}\n</ol>\n${end("fm-toc")}\n</nav>`;
}

function preface(book) {
  if (!book.preface) return "";
  const sign = book.config.prefaceSignature ?? book.config.authors.join(", ");
  return `<section class="bk-preface th-recto" id="fm-preface">\n<h1>${LABELS.preface}</h1>\n${book.preface}\n<p class="bk-signature">${esc(sign)}</p>\n${end("fm-preface")}\n</section>`;
}

/* ---------- body ---------- */

function partOpener(part) {
  return `<section class="bk-part th-recto" id="${part.id}">\n<p class="bk-part-label">${esc(part.label)}</p>\n<h1 class="bk-part-title">${part.titleHtml}</h1>\n${end(part.id)}\n</section>`;
}

function chapter(ch) {
  return [
    `<section class="bk-chapter th-recto" id="${ch.id}">`,
    `<header class="bk-opener">`,
    `<p class="bk-chapter-label">${LABELS.chapter} <span class="bk-chapter-number">${ch.number}</span></p>`,
    `<h1 class="bk-chapter-title">${ch.titleHtml}</h1>`,
    `</header>`,
    ch.html,
    ch.notesHtml,
    end(ch.id),
    `</section>`,
  ].join("\n");
}

/* ---------- back matter ---------- */

function answers(book, ctx) {
  if (!book.hasAnswers) return "";
  const out = [`<section class="bk-answers th-recto" id="bm-answers">`, `<h1>${LABELS.answers}</h1>`];
  for (const ch of book.chapters) {
    const blocks = ch.exerciseBlocks.filter((b) => b.answers);
    if (!blocks.length) continue;
    out.push(`<h2 class="bk-answers-chapter">${LABELS.chapter} ${ch.number}. ${ch.titleHtml}</h2>`);
    for (const b of blocks) {
      out.push(`<ol class="bk-answer-list" id="${b.answers.id}">`);
      for (const a of b.answers.items) {
        const page = ctx.pageOf(a.exercise.id);
        const at = page ? ` <span class="bk-answer-page">(${LABELS.pageShort}&nbsp;${pg(page)})</span>` : "";
        const head = `<a class="bk-label" href="#${a.exercise.id}">${a.exercise.label}</a>${at}.`;
        const html = /^<p>/.test(a.html) ? a.html.replace(/^<p>/, `<p>${head} `) : `<p>${head}</p>${a.html}`;
        out.push(`<li id="${a.id}">${html}</li>`);
      }
      out.push(`</ol>`);
    }
  }
  out.push(end("bm-answers"), `</section>`);
  return out.join("\n");
}

/* Consecutive pages as ranges: 3, 7, 8, 9 → "3, 7–9". */
export function pageRanges(pages) {
  const nums = [...new Set(pages.map(Number).filter((p) => Number.isFinite(p) && p > 0))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length; ) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    out.push(j - i >= 2 ? `${nums[i]}–${nums[j]}` : j > i ? `${nums[i]}, ${nums[j]}` : `${nums[i]}`);
    i = j + 1;
  }
  return out.join(", ");
}

/** Index entries grouped by Vietnamese first letter, sorted by the Vietnamese collation. */
export function indexGroups(entries, pageOf) {
  const byEntry = new Map();
  for (const e of entries) {
    const key = e.entry.normalize("NFC");
    if (!byEntry.has(key)) byEntry.set(key, []);
    byEntry.get(key).push(e.anchor);
  }
  const sorted = [...byEntry].sort(([a], [b]) => collator.compare(a, b) || (a < b ? -1 : 1));
  const groups = [];
  for (const [entry, anchors] of sorted) {
    const letter = indexLetter(entry);
    if (groups.at(-1)?.letter !== letter) groups.push({ letter, entries: [] });
    groups.at(-1).entries.push({ entry, anchors, pages: pageRanges(anchors.map(pageOf)) });
  }
  return groups;
}

function index(book, ctx) {
  if (!book.hasIndex || ctx.target === "web") return "";
  const groups = indexGroups(book.index, (a) => ctx.pageOf(a));
  return [
    `<section class="bk-index th-recto" id="bm-index">`,
    `<h1>${LABELS.index}</h1>`,
    `<div class="bk-index-columns">`,
    ...groups.map(
      (g) =>
        `<div class="bk-index-group"><p class="bk-index-letter">${esc(g.letter)}</p><ul>${g.entries
          .map((e) => `<li><span class="bk-index-entry">${esc(e.entry)}</span> ${e.pages ? pg(e.pages) : pg("")}</li>`)
          .join("")}</ul></div>`,
    ),
    `</div>`,
    end("bm-index"),
    `</section>`,
  ].join("\n");
}

function colophon(book) {
  const c = book.config.colophon;
  if (!c) return "";
  const credits = (c.credits ?? []).map(([role, name]) => `<tr><th scope="row">${esc(role)}</th><td>${esc(name)}</td></tr>`).join("");
  return [
    `<section class="bk-colophon" id="bm-colophon" aria-label="${LABELS.colophon}">`,
    `<div class="bk-colophon-block">`,
    `<p class="bk-colophon-title">${esc(book.config.title)}</p>`,
    credits ? `<table class="bk-credits"><tbody>${credits}</tbody></table>` : "",
    ...lines(c.lines).map((l) => `<p>${esc(l)}</p>`),
    book.config.isbn ? `<p>${LABELS.isbn}: ${esc(formatIsbn(book.config.isbn))}</p>` : "",
    `</div>`,
    end("bm-colophon"),
    `</section>`,
  ].join("\n");
}

/* ---------- regions (for running heads and folios) ---------- */

/**
 * The page-starting pieces in order. `verso`/`recto`: the running head on
 * left/right pages ("sections" = the section current on that page);
 * `folio`: whether pages show their number; `opener`: no running head on
 * the first page; `side`: the region starts on a recto (odd) or verso
 * (even) page — a blank page goes before it when it would not.
 */
export function regions(book) {
  const r = [
    { id: "fm-half" },
    { id: "fm-title", side: "recto" },
    { id: "fm-copyright" },
    { id: "fm-toc", side: "recto", verso: LABELS.contents, recto: LABELS.contents, folio: true, opener: true },
  ];
  if (book.preface) r.push({ id: "fm-preface", side: "recto", verso: LABELS.preface, recto: LABELS.preface, folio: true, opener: true });
  for (const part of book.parts) {
    if (part.id) r.push({ id: part.id, side: "recto" });
    for (const ch of part.chapters) {
      r.push({ id: ch.id, side: "recto", verso: `${LABELS.chapter} ${ch.number} · ${ch.short}`, recto: "sections", sections: ch.sections, fallback: ch.short, folio: true, opener: true });
    }
  }
  if (book.hasAnswers) r.push({ id: "bm-answers", side: "recto", verso: LABELS.answers, recto: LABELS.answers, folio: true, opener: true });
  if (book.hasIndex) r.push({ id: "bm-index", side: "recto", verso: LABELS.index, recto: LABELS.index, folio: true, opener: true });
  if (book.config.colophon) r.push({ id: "bm-colophon", side: "verso" });
  return r;
}

/** The interior as one HTML body, for a pass with `ctx`. */
export function interiorHtml(book, ctx) {
  const pieces = [
    halfTitle(book),
    titlePage(book),
    copyrightPage(book),
    contents(book, ctx),
    preface(book),
    ...book.parts.flatMap((p) => [p.id ? partOpener(p) : "", ...p.chapters.map(chapter)]),
    answers(book, ctx),
    index(book, ctx),
    colophon(book),
  ].filter(Boolean);
  // Chromium honours break-before: right/left as a plain page break and never
  // adds the blank page that puts a chapter on a recto; the blanks are
  // inserted here instead, where the previous pass says one is needed.
  const body = pieces
    .map((piece) => {
      const id = /^<\w+ class="[^"]*" id="([^"]+)"/.exec(piece)?.[1];
      return id && ctx.blankBefore?.(id) ? `<div class="bk-blank" aria-hidden="true"></div>\n${piece}` : piece;
    })
    .join("\n\n");
  const html = book.deferred.resolve(body, ctx);
  if (html.includes("")) throw new BookError("internal: a placeholder was left in the HTML");
  return `<div class="bk-book">\n${html}\n</div>`;
}
