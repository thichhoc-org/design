/* ============================================================
   @thichhoc-org/markdown — Markdown + TeX → sanitised HTML.

   One renderer for every surface that shows authored text: the
   React exam UI (in the browser), the exam renderer and the print
   engine (in Node). Pure: no DOM, no Node built-ins, no network.

     · Markdown: CommonMark + GitHub tables and strikethrough;
     · math: $…$ inline, $$…$$ display (own lines or inline), drawn
       by KaTeX as HTML (for the eye) + MathML (for screen readers),
       so the output needs no client JavaScript;
     · sanitising: raw HTML is ESCAPED, never passed through; links
       and images keep only http(s), mailto, tel, relative URLs and
       raster data: images; KaTeX runs untrusted (no \href, \url,
       \includegraphics, \htmlClass…) with expansion limits;
     · Vietnamese typesetting on the text (see typeset.js).

   Styles: import "@thichhoc-org/markdown/markdown.css" (KaTeX's CSS and
   fonts, plus the math and Vietnamese rules).
   ============================================================ */
import MarkdownIt from "markdown-it";
import katex from "katex";
import "katex/contrib/mhchem";
import { decimalCommaTex, typeset } from "./typeset.js";

export { typeset, formatNumber, decimalCommaTex, NBSP, NNBSP } from "./typeset.js";

/** Thrown in `strict` mode when a formula does not parse. */
export class MarkdownError extends Error {
  constructor(message, tex) {
    super(message);
    this.name = "MarkdownError";
    this.tex = tex;
  }
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- URLs ---------- */

const SAFE_SCHEMES = new Set(["http", "https", "mailto", "tel"]);
const SAFE_DATA = /^data:image\/(?:png|jpeg|gif|webp)[;,]/i;

/**
 * Whether a URL may appear in href/src: a relative URL or fragment, an
 * http(s)/mailto/tel URL, or a raster data: image. Everything else —
 * javascript:, vbscript:, file:, data:text/html, data:image/svg+xml — is
 * refused (the link becomes plain text).
 */
export function isSafeUrl(url) {
  // Browsers drop ASCII whitespace and control characters inside a scheme
  // ("java\tscript:"); do the same before looking at it.
  const s = String(url).replace(/[\u0000- \u007f]/g, "");
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  if (!m) return true;
  const scheme = m[1].toLowerCase();
  if (scheme === "data") return SAFE_DATA.test(s);
  return SAFE_SCHEMES.has(scheme);
}

/* ---------- math ---------- */

/* "htmlAndMathml" (default): KaTeX's HTML for the eye, needing its CSS and
   fonts, plus hidden MathML for screen readers. "mathml": MathML only, which
   browsers draw natively — for static pages that ship no KaTeX assets. */
const MATH_OUTPUTS = new Set(["htmlAndMathml", "mathml"]);

const KATEX_OPTIONS = {
  output: "htmlAndMathml",
  throwOnError: true,
  strict: "ignore",
  maxSize: 20,
  maxExpand: 500,
  // An untrusted command (\href, \url, \includegraphics, \html…) is drawn
  // as its own name in this colour: the text colour, so paper stays ink-only.
  errorColor: "currentColor",
};

/**
 * One formula → HTML (KaTeX markup + MathML, or MathML only with
 * `output: "mathml"`). `display` centres it on its own line. A formula that does not parse throws MarkdownError when `strict`,
 * otherwise it is shown as escaped TeX in <code class="th-math-error">.
 */
export function renderMath(tex, { display = false, strict = false, decimalComma = true, output = "htmlAndMathml" } = {}) {
  const src = decimalComma ? decimalCommaTex(tex) : String(tex);
  const refused = [];
  // Never trust a formula: links, images and raw HTML classes/styles are
  // refused. Recording them lets strict mode fail instead of printing "\href".
  const trust = (context) => {
    refused.push(context.command);
    return false;
  };
  try {
    const html = katex.renderToString(src, { ...KATEX_OPTIONS, output: MATH_OUTPUTS.has(output) ? output : KATEX_OPTIONS.output, trust, displayMode: display });
    if (strict && refused.length) throw new Error(`${refused.join(", ")} is not allowed in a formula`);
    return html;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (strict) throw new MarkdownError(`math: ${message}`, String(tex));
    return `<code class="th-math-error" title="${escapeHtml(message)}">${escapeHtml(tex)}</code>`;
  }
}

/* Inline: $…$ and $$…$$ (display). Pandoc's rule keeps prices and the
   like literal: the opening $ is not followed by a space, the closing $
   is not preceded by a space nor followed by a digit. \$ is a literal $. */
function mathInline(state, silent) {
  const { src, pos, posMax } = state;
  if (src.charCodeAt(pos) !== 0x24 /* $ */) return false;
  const display = src.charCodeAt(pos + 1) === 0x24;
  const open = display ? 2 : 1;
  const start = pos + open;
  if (start >= posMax) return false;
  if (!display && /\s/.test(src[start])) return false;

  let end = start;
  for (;;) {
    end = src.indexOf(display ? "$$" : "$", end);
    if (end === -1 || end >= posMax) return false;
    let backslashes = 0;
    for (let i = end - 1; i >= start && src[i] === "\\"; i--) backslashes++;
    if (backslashes % 2 === 1) {
      end += 1;
      continue;
    }
    if (!display && (/\s/.test(src[end - 1]) || /\d/.test(src[end + 1] ?? ""))) {
      end += 1;
      continue;
    }
    break;
  }
  const content = src.slice(start, end);
  if (!content.trim()) return false;
  if (!silent) {
    const token = state.push(display ? "math_inline_display" : "math_inline", "math", 0);
    token.content = content;
    token.markup = display ? "$$" : "$";
  }
  state.pos = end + open;
  return true;
}

/* Block: $$ on its own line(s).
     $$                 $$ x^2 + y^2 $$
     x^2 + y^2
     $$                                                               */
function mathBlock(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) return false;
  if (state.src.slice(pos, pos + 2) !== "$$") return false;
  const first = state.src.slice(pos + 2, max);

  let content;
  let next = startLine;
  if (first.trim().endsWith("$$") && first.trim().length >= 2) {
    // One line: $$ … $$ (and nothing after it).
    content = first.trim().slice(0, -2);
  } else {
    const lines = [first];
    let closed = false;
    while (++next < endLine) {
      pos = state.bMarks[next] + state.tShift[next];
      max = state.eMarks[next];
      if (pos < max && state.sCount[next] < state.blkIndent) break;
      const line = state.src.slice(pos, max);
      if (line.trimEnd().endsWith("$$")) {
        lines.push(line.trimEnd().slice(0, -2));
        closed = true;
        break;
      }
      lines.push(line);
    }
    if (!closed) return false;
    content = lines.join("\n");
  }
  if (!content.trim()) return false;
  if (silent) return true;
  const token = state.push("math_block", "math", 0);
  token.block = true;
  token.content = content;
  token.markup = "$$";
  token.map = [startLine, next + 1];
  state.line = next + 1;
  return true;
}

/* ---------- the renderer ---------- */

function createRenderer({ strict, decimalComma, typography, mathOutput: output }) {
  const md = new MarkdownIt("default", { html: false, linkify: false, typographer: false, breaks: false });
  md.validateLink = isSafeUrl;

  md.inline.ruler.after("escape", "math_inline", mathInline);
  md.block.ruler.after("blockquote", "math_block", mathBlock, { alt: ["paragraph", "reference", "blockquote", "list"] });

  const math = (display) => (tokens, i) => renderMath(tokens[i].content, { display, strict, decimalComma, output });
  // Punctuation right after an inline formula stays on its line: "… kính $AB$."
  // must not wrap the full stop alone onto the next line.
  md.core.ruler.push("th_math_punctuation", (state) => {
    for (const block of state.tokens) {
      const c = block.children ?? [];
      for (let i = 0; i < c.length - 1; i++) {
        if (c[i].type !== "math_inline" || c[i + 1].type !== "text") continue;
        const m = /^[.,;:!?)\]…»”’]+/.exec(c[i + 1].content);
        if (!m) continue;
        c[i].meta = { ...c[i].meta, after: m[0] };
        c[i + 1].content = c[i + 1].content.slice(m[0].length);
      }
    }
  });
  md.renderer.rules.math_inline = (tokens, i) => {
    const html = renderMath(tokens[i].content, { strict, decimalComma, output });
    const after = tokens[i].meta?.after;
    return after ? `<span class="th-math-nowrap">${html}${escapeHtml(after)}</span>` : html;
  };
  md.renderer.rules.math_inline_display = math(true);
  md.renderer.rules.math_block = (tokens, i) =>
    `<div class="th-math-display">${renderMath(tokens[i].content, { display: true, strict, decimalComma, output })}</div>\n`;

  // External links never get the opener; an author's link is not a referral.
  const linkOpen = md.renderer.rules.link_open ?? ((tokens, i, opts, env, self) => self.renderToken(tokens, i, opts));
  md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
    const href = tokens[i].attrGet("href") ?? "";
    if (/^https?:/i.test(href)) tokens[i].attrSet("rel", "noopener noreferrer");
    return linkOpen(tokens, i, opts, env, self);
  };

  if (typography) {
    // Text tokens only: code, math and URLs are other token types. Images
    // nest their alt text one level down.
    const walk = (tokens) => {
      for (const t of tokens ?? []) {
        if (t.type === "text") t.content = typeset(t.content);
        else if (t.children) walk(t.children);
      }
    };
    md.core.ruler.push("th_typeset", (state) => walk(state.tokens));
  }
  return md;
}

const cache = new Map();
function rendererFor(options) {
  const key = `${options.strict}|${options.decimalComma}|${options.typography}|${options.mathOutput}`;
  let md = cache.get(key);
  if (!md) cache.set(key, (md = createRenderer(options)));
  return md;
}

/**
 * Markdown + TeX → sanitised HTML.
 *
 * `inline: true` renders one paragraph's content without the <p> (choice
 * text, table cells, titles). Block math is not recognised inline.
 * `mathOutput: "mathml"` renders formulas as MathML only (see renderMath).
 */
export function renderMarkdown(source, { inline = false, strict = false, decimalComma = true, typography = true, mathOutput = "htmlAndMathml" } = {}) {
  const md = rendererFor({ strict, decimalComma, typography, mathOutput });
  const src = String(source ?? "");
  return inline ? md.renderInline(src) : md.render(src);
}
