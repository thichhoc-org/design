/* @thichhoc-org/slides without a browser: parsing, layouts, the HTML documents,
   the stylesheets' token discipline, theme contrast, the type-scale floor,
   and the PPTX template. Real PDFs and PNGs: test/render.browser.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import JSZip from "jszip";
import { tokens } from "@thichhoc-org/tokens";
import {
  DeckError,
  LAYOUTS,
  MIN_TEXT_PX,
  PROJECTION,
  buildPptx,
  contrast,
  deckDocument,
  geometry,
  linkedFiles,
  parseDeck,
  themeColours,
} from "../src/index.js";
import { PPTX_LAYOUTS } from "../src/pptx.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const LESSON = read("../examples/bai-giang-luc-hap-dan/deck.md");
const COMPANY = read("../examples/gioi-thieu-thichhoc/deck.md");
const deckOf = (body, meta = "title: Thử") => parseDeck(`---\n${meta}\n---\n${body}`);
const sections = (html) => html.match(/<section class="th-slide/g)?.length ?? 0;

test("one --- per slide; fences and $$ blocks never split", () => {
  const { slides } = deckOf("# Bìa\n---\n## Mã\n```md\n---\n```\n---\n## Công thức\n$$\nx\n---\ny\n$$\n");
  assert.equal(slides.length, 3);
  assert.equal(slides[1].layout, "code");
  assert.equal(slides[2].layout, "math");
});

test("directives, notes, columns and the hidden answer", () => {
  const { slides } = deckOf(
    "# Bìa\n---\n<!-- layout: stat; theme: teal; eyebrow: Số liệu, 2026 -->\n# 42\nNhãn\nNote: nói chậm\nvà rõ\n---\n## Hai cột\nTrái\n|||\nPhải\n---\n## Câu 1\nHỏi?\n???\nĐáp.\n",
  );
  assert.deepEqual(slides[1].directives, { layout: "stat", theme: "teal", eyebrow: "Số liệu, 2026" });
  assert.equal(slides[1].notes, "nói chậm\nvà rõ");
  assert.ok(!slides[1].body.includes("Note"));
  assert.equal(slides[2].layout, "columns");
  assert.deepEqual(slides[2].columns, ["Trái", "Phải"]);
  assert.equal(slides[3].layout, "exercise");
  assert.equal(slides[3].answer, "Đáp.");
});

test("layouts are inferred from what a slide holds", () => {
  const { slides } = deckOf(
    [
      "# Bìa",
      "# Phần một",
      "## Ý\n- a\n- b",
      "> Câu nói\n> — Ai đó",
      "![Mô tả](a.svg)",
      "## Hình\n![Mô tả](a.svg)\n\nGiải thích",
      "## Bảng\n| a | b |\n|---|---|\n| 1 | 2 |",
    ].join("\n---\n"),
  );
  assert.deepEqual(
    slides.map((s) => s.layout),
    ["title", "section", "content", "quote", "image", "figure", "table"],
  );
  assert.deepEqual(
    slides.map((s) => s.theme),
    ["teal", "teal", "paper", "teal", "ink", "paper", "paper"],
  );
});

test("a deck theme of ink darkens the content slides, not the teal moments", () => {
  const { slides } = deckOf("# Bìa\n---\n## Nội dung\nchữ", "title: Thử\ntheme: ink");
  assert.deepEqual(
    slides.map((s) => s.theme),
    ["teal", "ink"],
  );
});

test("problems are reported with the slide number, all at once", () => {
  assert.throws(() => parseDeck("# Không có front matter"), /needs a "title"/);
  assert.throws(
    () => deckOf("# Bìa\n---\n<!-- layout: poster -->\n## x\n---\n## Hỏi\n???\nĐáp\n???\nLại"),
    (e) => e instanceof DeckError && e.problems.length === 2 && /slide 2: unknown layout "poster"/.test(e.problems[0]) && /slide 3: one \?\?\?/.test(e.problems[1]),
  );
  assert.throws(() => deckOf("# Bìa\n---\n<!-- layout: content -->\n## x\n|||\ny"), /\|\|\| \(two columns\) belongs on a columns slide/);
  assert.throws(() => deckOf("# Bìa", "title: Thử\ntheme: teal"), /deck "theme" is paper or ink/);
  assert.throws(() => deckOf("# Bìa", "title: Thử\ncolour: red"), /unknown front-matter field "colour"/);
  // A formula that does not parse, an image without a description.
  assert.throws(() => deckDocument(deckOf("# Bìa\n---\n## x\n$\\frac{$")), /slide 2: the formula/);
  assert.throws(() => deckDocument(deckOf("# Bìa\n---\n<!-- layout: figure -->\n## x\n![](a.svg)")), /needs a description/);
});

test("every layout renders", () => {
  const src = {
    title: "# Bìa\nPhụ đề",
    agenda: "## Mục lục\n1. a\n2. b",
    section: "# Phần",
    content: "## Ý\n- a",
    columns: "## Hai\nTrái\n|||\nPhải",
    image: "![Mô tả](a.svg)",
    figure: "## Hình\n![Mô tả](a.svg \"Hình 1.\")\n\nChữ",
    stat: "# 42\nNhãn\n\nNguồn",
    quote: "> Câu\n> — Ai",
    math: "## Công thức\n$$x^2$$",
    code: "## Mã\n```js\nlet x = 1;\n```",
    table: "## Bảng\n| a | b |\n|---|---|\n| 1 | 2 |",
    exercise: "## Hỏi\nGì?\n???\nĐáp",
    closing: "# Cảm ơn",
  };
  assert.deepEqual(Object.keys(src).sort(), [...LAYOUTS].sort());
  const body = LAYOUTS.map((l) => `<!-- layout: ${l} -->\n${src[l]}`).join("\n---\n");
  const html = deckDocument(deckOf(body, "title: Thử\ncontact:\n  - contact@thichhoc.com"));
  for (const l of LAYOUTS) assert.match(html, new RegExp(`th-slide layout-${l} `), l);
  assert.match(html, /class="stat-number">42</);
  assert.match(html, /class="attribution">Ai</);
  assert.match(html, /<li>contact@thichhoc\.com<\/li>/);
  assert.match(html, /<figcaption>Hình\u00a01\.<\/figcaption>/);
});

test("print document: an exercise prints twice unless answers is false; the screen deck carries the runtime", () => {
  const deck = parseDeck(LESSON);
  const exercises = deck.slides.filter((s) => s.answer != null).length;
  assert.ok(exercises >= 1);
  const print = deckDocument(deck, { mode: "print" });
  assert.equal(sections(print), deck.slides.length + exercises);
  assert.doesNotMatch(print, /<script/);
  assert.equal(sections(deckDocument(deck, { mode: "print", answers: false })), deck.slides.length);
  const one = deckDocument(deck, { mode: "print", only: 14 });
  assert.equal(sections(one), 1);
  assert.match(one, /class="th-slide[^"]*is-revealed/);
  assert.doesNotMatch(deckDocument(deck, { mode: "print", only: 14, step: 0 }), /class="th-slide[^"]*is-revealed/);
  const screen = deckDocument(deck, { mode: "screen" });
  assert.equal(sections(screen), deck.slides.length);
  assert.match(screen, /<script>[\s\S]*thichhoc-deck/);
  assert.match(screen, /id="th-deck-meta">\{"title":"Lực hấp dẫn","total":15,"duration":40\}/);
  // Unique ids per slide: hidden slides never break the logo's gradients.
  const ids = [...screen.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test("linked files are what the build copies", () => {
  assert.deepEqual(linkedFiles(parseDeck(LESSON)), ["khau-phao-newton.svg", "nghich-dao-binh-phuong.svg"]);
  assert.deepEqual(linkedFiles(parseDeck(COMPANY)), []);
});

test("stylesheets use token variables only: no hex colours, no px sizes", () => {
  for (const f of ["../src/slides.css", "../src/runtime/deck.css"]) {
    // .sr-only is the standard visually-hidden pattern (a 1 px clipped box).
    const css = read(f)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\.sr-only \{[^}]*\}/, "");
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, f);
    // em (relative to the text) is a proportion, not a size; every size is a token × factor.
    assert.doesNotMatch(css, /\b\d+(\.\d+)?(px|pt|rem|mm|ms|s)\b(?![-\w])/, f);
  }
});

test("geometry: the slide page of the tokens, 1920 × 1080 raster", () => {
  const g = geometry();
  assert.ok(Math.abs(g.css.width - 1280) < 0.05 && g.css.height === 720, JSON.stringify(g.css));
  assert.deepEqual(g.raster, { width: 1920, height: 1080 });
  assert.equal(g.density, 1.5);
});

test("projection type scale: the smallest step is above the floor, body above 28 px", () => {
  // slides.css uses caption (the smallest token) for footers, captions, sources.
  const px = (name) => tokens.text[name].size * PROJECTION;
  assert.ok(px("caption") >= MIN_TEXT_PX, `caption ${px("caption")} px`);
  assert.ok(px("body") >= 28, `body ${px("body")} px`);
  assert.equal(MIN_TEXT_PX, 28);
  for (const step of ["caption", "small", "body", "lead", "h3", "h2", "display"]) assert.ok(read("../src/slides.css").includes(`--t-${step})`), step);
});

test("themes: every text colour is at least 3:1 (all slide text is large text); body on paper and ink 4.5:1", () => {
  for (const [name, t] of Object.entries(themeColours())) {
    for (const k of ["fg", "soft", "faint", "accent"]) {
      for (const bg of ["bg", "card"]) {
        const r = contrast(t[k], t[bg]);
        assert.ok(r >= 3, `${name}: ${k} on ${bg} is ${r.toFixed(2)}:1`);
        if (name !== "teal" && k !== "accent") assert.ok(r >= 4.5, `${name}: ${k} on ${bg} is ${r.toFixed(2)}:1`);
      }
    }
  }
});

test("PPTX template: deterministic, every layout, the tokens' colours and fonts", async () => {
  const backgrounds = { teal: readFileSync(new URL("../templates/backgrounds/teal-motif.png", import.meta.url)), quote: readFileSync(new URL("../templates/backgrounds/teal-motif-quote.png", import.meta.url)) };
  const a = await buildPptx({ backgrounds });
  const b = await buildPptx({ backgrounds });
  assert.equal(Buffer.compare(a, b), 0, "same bytes");
  const zip = await JSZip.loadAsync(a);
  const layouts = Object.keys(zip.files).filter((n) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(n));
  assert.equal(layouts.length, PPTX_LAYOUTS.length + 1, "one layout per master + pptxgenjs' default");
  const names = await Promise.all(layouts.map(async (n) => /<p:cSld name="([^"]*)"/.exec(await zip.file(n).async("string"))?.[1]));
  for (const n of PPTX_LAYOUTS) assert.ok(names.includes(n), n);
  const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  assert.equal(slides.length, PPTX_LAYOUTS.length, "one example slide per layout");
  const theme = await zip.file("ppt/theme/theme1.xml").async("string");
  assert.match(theme, new RegExp(`<a:dk1><a:srgbClr val="${tokens.color.light.ink.slice(1).toUpperCase()}"/>`));
  assert.match(theme, new RegExp(`<a:accent1><a:srgbClr val="${tokens.color.light.accent.slice(1).toUpperCase()}"/>`));
  assert.match(theme, /<a:latin typeface="Bricolage Grotesque"/);
  assert.match(theme, /<a:latin typeface="Be Vietnam Pro"/);
  // The logo is stored once, whatever the number of masters.
  const media = Object.keys(zip.files).filter((n) => n.startsWith("ppt/media/"));
  assert.ok(media.every((n) => /^ppt\/media\/image-\d+\.png$/.test(n)), media.join(", "));
  assert.equal(media.length, 4);
  assert.match(await zip.file("docProps/core.xml").async("string"), /<dcterms:created[^>]*>2026-01-01T00:00:00Z</);
});
