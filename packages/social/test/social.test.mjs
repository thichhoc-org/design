/* Browser-free tests: they run in CI. The renders themselves are covered by
   test/render.browser.mjs (`pnpm --filter @thichhoc-org/social test:render`). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tokens } from "@thichhoc-org/tokens";
import { FORMATS, LAYOUTS, THEMES, SpecError, buildHtml, expandSpec, parseSpec, validateSpec } from "../src/index.js";

const PKG = new URL("..", import.meta.url);
const sample = (layout) =>
  ({
    tip: { title: "Tự kiểm tra", body: "Gấp sách lại." },
    quote: { body: "Học thầy không tày học bạn.", attribution: "Tục ngữ" },
    title: { title: "Ôn cách quãng" },
    list: { title: "Ba bước", items: ["Một", "Hai", "Ba"] },
    announcement: { title: "Bài viết mới", cta: "thichhoc.com/blog" },
    collection: { title: "Đề thi *Toán* 9", items: ["Có đáp án"], badge: "48 đề", sheet: "Toán" },
    mark: {},
    spotlight: { title: "Đề thi có đáp án", cta: "dethi.thichhoc.com" },
    lesson: { title: "Căn bậc hai", start: 2, formula: "$\\sqrt{A^2} = |A|$" },
  })[layout];

test("one template set per tokens.format entry, all eight of them", () => {
  assert.deepEqual(FORMATS.sort(), Object.keys(tokens.format).sort());
  assert.ok(["og", "post-square", "post-portrait", "story", "reel", "fb-cover", "avatar", "yt-thumb"].every((f) => FORMATS.includes(f)));
});

test("every format × layout × theme builds a document at the canvas's exact size", () => {
  for (const format of FORMATS) {
    const f = tokens.format[format];
    for (const layout of LAYOUTS) {
      if ((layout === "collection" || layout === "spotlight") && format !== "og") continue;
      for (const theme of THEMES) {
        const html = buildHtml(validateSpec({ format, layout, theme, ...sample(layout) }));
        assert.match(html, new RegExp(`--w:${f.width}px;--h:${f.height}px;`));
        assert.match(html, new RegExp(`data-safe-box="${f.safe.join(" ")}"`));
        assert.match(html, /<meta charset="utf-8">/);
        assert.match(html, /<svg/, "the daisy is inlined");
        assert.doesNotMatch(html, /undefined|NaN/);
      }
    }
  }
});

test("dark themes get the dark lockup, paper gets the light one; ink flips the token scheme", () => {
  const paper = buildHtml(validateSpec({ format: "post-square", layout: "tip", theme: "paper", title: "a" }));
  const ink = buildHtml(validateSpec({ format: "post-square", layout: "tip", theme: "ink", title: "a" }));
  assert.match(paper, /data-theme="light"/);
  assert.match(ink, /data-theme="dark"/);
  assert.match(paper, /clip-path=/, "light lockup has the teal tile");
});

test("fonts are local @font-face only: every brand file, no local(), no network", () => {
  const html = buildHtml(validateSpec({ format: "og", layout: "title", title: "a" }), { fontBase: "/fonts/" });
  const fonts = JSON.parse(readFileSync(new URL(import.meta.resolve("@thichhoc-org/brand/fonts.json")), "utf8"));
  for (const f of Object.values(fonts.files)) assert.ok(html.includes(`url("/fonts/${f.file}")`), f.file);
  assert.doesNotMatch(html, /local\(/);
  const urls = [...html.matchAll(/https?:\/\/[^\s"')]+/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(urls)], ["http://www.w3.org/2000/svg"]);
});

test("text is escaped; *emphasis* becomes <em>", () => {
  const html = buildHtml(validateSpec({ format: "og", layout: "tip", title: "<b>x</b> *nhớ lâu*" }));
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt; <em>nhớ lâu<\/em>/);
});

test("lesson slides: numeral, KaTeX math with its stylesheet, code, board", () => {
  const f = buildHtml(validateSpec({ format: "post-portrait", layout: "lesson", title: "Thử $x = 1$", start: 2, formula: "Vế trái: $\\sqrt{4} = 2$\n$2 \\neq -2$" }));
  assert.match(f, /class="lesson-num" data-safe>02</);
  assert.match(f, /class="katex"/);
  assert.match(f, /url\(\/katex\/KaTeX_/, "KaTeX fonts come from the private origin");
  assert.equal((f.match(/class="formula-line"/g) ?? []).length, 2);
  const plain = buildHtml(validateSpec({ format: "post-portrait", layout: "tip", title: "Không có công thức" }));
  assert.doesNotMatch(plain, /KaTeX_/, "no math, no KaTeX stylesheet");
  const c = buildHtml(validateSpec({ format: "post-portrait", layout: "lesson", title: "Đảo chuỗi", code: "s = 'a<b'\nprint(s[::-1])" }));
  assert.match(c, /<pre class="code" data-safe><code>s = &#39;a&lt;b&#39;/);
  const b = buildHtml(validateSpec({ format: "post-portrait", layout: "lesson", title: "Chiếu hết", board: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", highlight: ["a1"] }));
  assert.equal((b.match(/class="sq /g) ?? []).length, 64);
  assert.equal((b.match(/class="sq [^"]*sq--hl"/g) ?? []).length, 1);
  assert.equal((b.match(/<span class="pc"><svg aria-hidden="true"/g) ?? []).length, 9, "9 pieces, each the Cburnett SVG");
  assert.doesNotMatch(b, /[\u2654-\u265F]/, "no Unicode chess glyphs");
  const m = buildHtml(validateSpec({ format: "post-portrait", layout: "lesson", title: "Xe a8", board: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", arrows: ["a1a8"], marked: ["g8"] }));
  assert.equal((m.match(/<polygon class="arrow"/g) ?? []).length, 1);
  assert.equal((m.match(/class="sq [^"]*sq--mark"/g) ?? []).length, 1);
  assert.throws(() => buildHtml(validateSpec({ format: "og", layout: "lesson", title: "a", formula: "$\\frac{1}{$" })), "broken TeX is an error, never published");
});

test("styles.css uses token variables only: no hex colours, no px sizes", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /\b\d+(\.\d+)?px\b/);
  assert.doesNotMatch(css, /\b\d+(\.\d+)?m?s\b/);
});

/* Contrast per theme, read from styles.css: every text colour a theme uses
   against its background. Every word on a canvas is WCAG large text — the
   renderer refuses anything smaller — so the floor is 3:1 (AA, large). */
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
test("every theme's text passes contrast on its background", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  for (const theme of THEMES) {
    const block = css.match(new RegExp(`\\.theme-${theme} \\{([^}]+)\\}`))[1];
    const vars = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)/g)].map((m) => [m[1], m[2]]));
    const scheme = theme === "ink" ? "dark" : "light";
    const value = (name) =>
      name.startsWith("brand-") ? tokens.brand[name.slice(6)] : tokens.color[scheme][name];
    const bg = value(vars.bg);
    const pairs = [
      ["fg", 3],
      ["fg-soft", 3],
      ["fg-faint", 3],
      ["eyebrow", 3],
      ["em", 3],
      ["num", 3],
    ];
    for (const [k, min] of pairs) {
      const r = contrast(value(vars[k]), bg);
      assert.ok(r >= min, `${theme}: --${k} (${vars[k]}) on --bg (${vars.bg}) is ${r.toFixed(2)}:1, needs ${min}`);
    }
    const cta = contrast(value(vars["cta-fg"]), value(vars["cta-bg"]));
    assert.ok(cta >= 4.5, `${theme}: CTA text is ${cta.toFixed(2)}:1`);
  }
  // collection: chip text on the chip, the count on its pollen sticker, the sheet's words on paper.
  const teal = css.match(/\.theme-teal \{ --chip-line[^}]*--chip-bg: var\(--([\w-]+)\)/)[1];
  assert.ok(contrast(tokens.brand.petal, tokens.brand[teal.slice(6)]) >= 4.5, "teal chip text");
  assert.ok(contrast(tokens.color.light.ink, tokens.color.light.pollen) >= 4.5, "the count on pollen");
  assert.ok(contrast(tokens.color.light.accent, tokens.color.light["paper-card"]) >= 4.5, "the sheet's kicker");
});

test("spotlight: only og, title needed, centred with a daisy at each side", () => {
  const html = buildHtml(validateSpec({ format: "og", layout: "spotlight", title: "Đề thi", cta: "dethi.thichhoc.com" }));
  assert.match(html, /layout-spotlight/);
  assert.match(html, /bg-daisy--left/);
  assert.throws(() => validateSpec({ format: "post-square", layout: "spotlight", title: "a" }), /"og" format only/);
  assert.throws(() => validateSpec({ format: "og", layout: "spotlight" }), /needs "title"/);
});

test("collection: the count splits into number and unit; only og, at most three chips", () => {
  const html = buildHtml(validateSpec({ format: "og", layout: "collection", title: "a", badge: "1250 đề", sheet: "Tin học", items: ["Có đáp án"] }));
  assert.match(html, /badge badge--long"><span class="badge-num" data-safe>1250<\/span><span class="badge-unit" data-safe>đề<\/span>/);
  assert.match(html, /class="sheet-title" data-safe>Tin học</);
  assert.match(html, /<ul class="chips"><li data-safe><svg class="tick"/);
  assert.throws(() => validateSpec({ format: "post-square", layout: "collection", title: "a" }), /"og" format only/);
  assert.throws(() => validateSpec({ format: "og", layout: "collection", title: "a", items: ["1", "2", "3", "4"] }), /at most 3/);
  assert.throws(() => validateSpec({ format: "og", layout: "collection", title: "a", badge: "một câu rất dài không phải con số" }), /badge/);
});

test("spec validation names the problem", () => {
  const bad = [
    [{ format: "tiktok", layout: "tip", title: "a" }, /format/],
    [{ format: "og", layout: "poster", title: "a" }, /layout/],
    [{ format: "og", layout: "tip" }, /needs "title"/],
    [{ format: "og", layout: "list", title: "a", items: [] }, /items/],
    [{ format: "og", layout: "tip", title: "a", colour: "red" }, /unknown field "colour"/],
    [{ format: "og", layout: "tip", title: "a", theme: "neon" }, /theme/],
    [{ format: "og", layout: "tip", title: 5 }, /"title" must be a string/],
    [{ format: "og", layout: "tip", title: "a", formula: "$x$" }, /only for layout "lesson"/],
    [{ format: "og", layout: "lesson", title: "a", board: "8/8" }, /FEN/],
    [{ format: "og", layout: "lesson", title: "a", formula: "$x$", code: "x" }, /one of/],
    [{ format: "og", layout: "lesson", title: "a", board: "8/8/8/8/8/8/8/8", highlight: ["z9"] }, /squares/],
    [{ format: "og", layout: "lesson", title: "a", board: "8/8/8/8/8/8/8/8", arrows: ["a1"] }, /moves such as/],
  ];
  for (const [spec, re] of bad) assert.throws(() => validateSpec(spec), (e) => e instanceof SpecError && re.test(e.message));
});

test("slides expand into a numbered carousel that inherits the top-level fields", () => {
  const slides = expandSpec({
    format: "post-portrait",
    layout: "list",
    eyebrow: "Từ vựng",
    title: "3 cách",
    slides: [{ layout: "title" }, { items: ["Một"] }, { items: ["Hai"], start: 2 }],
  });
  assert.equal(slides.length, 3);
  assert.deepEqual(slides.map((s) => s.slide), [1, 2, 3].map((index) => ({ index, total: 3 })));
  assert.equal(slides[0].layout, "title");
  assert.equal(slides[2].eyebrow, "Từ vựng");
  assert.match(buildHtml(slides[2]), /counter-reset: item 1/);
  assert.match(buildHtml(slides[1]), /Vuốt để xem tiếp/);
  assert.match(buildHtml(slides[2]), /03 \/ 03/);
});

test("Markdown specs: front matter is the fields, the body is the text or the list", async () => {
  const quote = await parseSpec("---\nformat: og\nlayout: quote\n---\nHọc thầy\nkhông tày học bạn.\n", "q.md");
  assert.equal(quote.body, "Học thầy không tày học bạn.");
  const list = await parseSpec("---\nformat: og\nlayout: list\ntitle: Ba bước\n---\n1. Một\n2. Hai\n", "l.md");
  assert.deepEqual(list.items, ["Một", "Hai"]);
  await assert.rejects(parseSpec("no front matter", "x.md"), SpecError);
});

test("committed examples match their specs and the templates (examples --check)", () => {
  execFileSync(process.execPath, ["scripts/examples.mjs", "--check"], { cwd: PKG, stdio: "pipe" });
});
