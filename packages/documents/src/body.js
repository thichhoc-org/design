/* ============================================================
   body.js — the Markdown body of a document, with the few
   directives paper needs and Markdown does not have.

   On a line of its own:
     {{lines 4}}      four ruled answer lines (print.answer-line apart)
     {{box 5}}        an outlined answer box, five lines high
     {{grid 6}}       a squared grid (print.answer-grid), six lines high
     {{page-break}}   start a new page
   Inside a sentence:
     {{blank}}        a dotted blank to fill in; {{blank 10}} is 10 em wide

   Raw HTML in Markdown is escaped (@thichhoc-org/markdown), so a
   directive is swapped for a private-use placeholder before
   rendering and for its HTML after.
   ============================================================ */
import { renderMarkdown } from "@thichhoc-org/markdown";
import { SpecError } from "./spec.js";

const OPEN = "";
const CLOSE = "";
const BLOCK = /^[ \t]*\{\{\s*(lines|box|grid|page-break)(?:\s+(\d+))?\s*\}\}[ \t]*$/;
const INLINE = /\{\{\s*blank(?:\s+(\d+))?\s*\}\}/g;
const ANY = /\{\{[^}]*\}\}/;

const LIMIT = 30;

function answerHtml(kind, n) {
  switch (kind) {
    case "lines":
      return `<div class="th-answer th-answer--lines" role="presentation">${"<span></span>".repeat(n)}</div>`;
    case "box":
      return `<div class="th-answer th-answer--box" role="presentation" style="--lines: ${n}"></div>`;
    case "grid":
      return `<div class="th-answer th-answer--grid" role="presentation" style="--lines: ${n}"></div>`;
    case "page-break":
      return `<div class="th-page-break" role="presentation"></div>`;
  }
}

/** Render a Markdown body with the directives above. `where` names the file in errors. */
export function renderBody(markdown, { where = "body" } = {}) {
  const slots = [];
  const put = (html) => `${OPEN}${slots.push(html) - 1}${CLOSE}`;
  let fence = null;
  const src = String(markdown ?? "")
    .split(/\r?\n/)
    .map((line, i) => {
      const f = /^\s*(`{3,}|~{3,})/.exec(line);
      if (f) fence = fence ? (f[1][0] === fence[0] && f[1].length >= fence.length ? null : fence) : f[1];
      if (fence || f) return line;
      const b = BLOCK.exec(line);
      if (b) {
        const n = b[2] === undefined ? (b[1] === "page-break" ? 0 : 3) : Number(b[2]);
        if (b[1] !== "page-break" && (n < 1 || n > LIMIT)) throw new SpecError(`${where}, line ${i + 1}: {{${b[1]} ${n}}} — use 1 to ${LIMIT} lines`);
        // A blank line on each side makes the placeholder a paragraph of its own.
        return `\n${put(answerHtml(b[1], n))}\n`;
      }
      const out = line.replace(INLINE, (_, w) => put(`<span class="th-blank" style="--w: ${Math.min(Number(w ?? 6), 40)}"></span>`));
      const left = ANY.exec(out);
      if (left) throw new SpecError(`${where}, line ${i + 1}: unknown directive ${left[0]} (known: {{lines n}}, {{box n}}, {{grid n}}, {{page-break}}, {{blank}})`);
      return out;
    })
    .join("\n");
  let html = renderMarkdown(src, { strict: true });
  html = html.replace(new RegExp(`<p>${OPEN}(\\d+)${CLOSE}</p>`, "g"), (_, i) => slots[+i]);
  html = html.replace(new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g"), (_, i) => slots[+i]);
  return html;
}

/**
 * Split a Markdown body at headings of `level` (2 → "## "), outside code
 * fences. Returns { intro, sections: [{ heading, body }] } — the Markdown
 * before the first heading, then one entry per heading.
 */
export function splitSections(markdown, level = 2) {
  const mark = new RegExp(`^#{${level}}\\s+(.*?)\\s*#*\\s*$`);
  const intro = [];
  const sections = [];
  let fence = null;
  for (const line of String(markdown ?? "").split(/\r?\n/)) {
    const f = /^\s*(`{3,}|~{3,})/.exec(line);
    if (f) fence = fence ? (f[1][0] === fence[0] && f[1].length >= fence.length ? null : fence) : f[1];
    const h = !fence && !f && mark.exec(line);
    if (h) sections.push({ heading: h[1], lines: [] });
    else (sections.length ? sections.at(-1).lines : intro).push(line);
  }
  return {
    intro: intro.join("\n").trim(),
    sections: sections.map((s) => ({ heading: s.heading, body: s.lines.join("\n").trim() })),
  };
}
