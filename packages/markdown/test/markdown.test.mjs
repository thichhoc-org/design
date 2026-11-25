import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MarkdownError,
  NBSP,
  NNBSP,
  decimalCommaTex,
  formatNumber,
  isSafeUrl,
  renderMarkdown,
  renderMath,
  typeset,
} from "../src/index.js";

/* Drop KaTeX's markup so assertions can read the prose around it. */
const prose = (html) => html.replace(/<span class="katex">[\s\S]*?<\/annotation><\/semantics><\/math><\/span>[\s\S]*?<\/span><\/span><\/span>/g, "[math]");

/* ---------- Markdown ---------- */

test("Markdown: emphasis, lists and GitHub tables", () => {
  const html = renderMarkdown("**đậm** *nghiêng* ~~gạch~~\n\n- một\n- hai\n\n| a | b |\n|---|--:|\n| 1 | 2 |");
  assert.match(html, /<strong>đậm<\/strong> <em>nghiêng<\/em> <s>gạch<\/s>/);
  assert.match(html, /<ul>\n<li>một<\/li>\n<li>hai<\/li>\n<\/ul>/);
  assert.match(html, /<table>[\s\S]*<th>a<\/th>[\s\S]*<td style="text-align:right">2<\/td>/);
});

test("inline mode has no paragraph", () => {
  assert.equal(renderMarkdown("*A.* hai", { inline: true }), "<em>A.</em> hai");
});

/* ---------- sanitising ---------- */

test("raw HTML is escaped, never passed through", () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\nchữ <img src=x onerror="alert(1)"> <b>đậm</b>');
  assert.doesNotMatch(html, /<script|<img|<b>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
});

test("unsafe link and image URLs are refused", () => {
  for (const url of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "vbscript:x", "file:///etc/passwd", "data:text/html,<b>", "data:image/svg+xml;base64,AA"]) {
    assert.equal(isSafeUrl(url), false, url);
    const html = renderMarkdown(`[a](${url}) ![b](${url})`);
    assert.doesNotMatch(html, /<a |<img /, url);
  }
  // Entity-encoded and whitespace-split schemes are still refused.
  assert.doesNotMatch(renderMarkdown("[a](&#106;avascript:alert(1))"), /<a /);
  assert.equal(isSafeUrl("java\tscript:alert(1)"), false);
});

test("safe URLs are kept; external links get rel", () => {
  for (const url of ["https://thichhoc.com", "http://x.vn/a?b=1", "mailto:a@b.vn", "tel:+84123", "/a/b", "hinh-1.svg", "#cau-3", "data:image/png;base64,AA"]) {
    assert.equal(isSafeUrl(url), true, url);
  }
  assert.equal(renderMarkdown("[x](https://thichhoc.com)", { inline: true }), '<a href="https://thichhoc.com" rel="noopener noreferrer">x</a>');
  assert.match(renderMarkdown("![Hình 1](hinh-1.svg)"), /<img src="hinh-1.svg" alt="Hình\u00a01">/);
});

/* ---------- math ---------- */

test("inline and display math render to KaTeX HTML + MathML, no script", () => {
  const html = renderMarkdown("Cho $x^2$.\n\n$$\n\\frac{a}{b}\n$$\n\nvà $$y$$ giữa dòng.");
  assert.equal((html.match(/<math /g) ?? []).length, 3);
  assert.match(html, /<annotation encoding="application\/x-tex">x\^2<\/annotation>/);
  assert.match(html, /<div class="th-math-display"><span class="katex-display">/);
  assert.match(html, /<math [^>]*display="block">[\s\S]*<annotation encoding="application\/x-tex">y</);
  assert.doesNotMatch(html, /<script/);
});

test("mathOutput: mathml gives MathML only, for pages without KaTeX's CSS", () => {
  const html = renderMarkdown("Cho $x = 2,5$.", { mathOutput: "mathml" });
  assert.match(html, /<math xmlns="http:\/\/www.w3.org\/1998\/Math\/MathML">/);
  assert.match(html, /<mn>2,5<\/mn>/);
  assert.doesNotMatch(html, /katex-html/);
  // The default renderer is unaffected (separate cache entry).
  assert.match(renderMarkdown("Cho $x$."), /katex-html/);
  assert.doesNotMatch(renderMath("x", { output: "mathml" }), /katex-html/);
});

test("dollar signs that are not math stay literal", () => {
  assert.equal(prose(renderMarkdown("giá 50$ và 30$", { inline: true })), "giá 50$ và 30$");
  assert.equal(renderMarkdown("\\$5 và \\$6", { inline: true }), "$5 và $6");
  assert.equal(renderMarkdown("$ x$", { inline: true }), "$ x$");
  assert.equal(renderMarkdown("`$x$`", { inline: true }), "<code>$x$</code>");
});

test("punctuation after inline math stays on its line", () => {
  const html = renderMarkdown("kính $AB$. Và $x$, $y$ rồi $z$ xong", { inline: true });
  assert.equal((html.match(/<span class="th-math-nowrap">/g) ?? []).length, 2);
  assert.match(html, /<\/span>\.<\/span> Và/);
  assert.match(html, /<\/span>,<\/span> /);
});

test("math is not parsed as Markdown", () => {
  const html = renderMarkdown("$a_1 * b_2 * c$");
  assert.doesNotMatch(html, /<em>/);
});

test("a bad formula is shown escaped, or throws in strict mode", () => {
  assert.match(renderMarkdown("$\\frac{<b>$"), /<code class="th-math-error" title="[^"]*">\\frac\{&lt;b&gt;<\/code>/);
  assert.throws(() => renderMarkdown("$\\frac{$", { strict: true }), (e) => e instanceof MarkdownError && e.tex === "\\frac{");
});

test("KaTeX runs untrusted: no links or HTML from a formula", () => {
  for (const tex of ["\\href{javascript:alert(1)}{x}", "\\url{https://x}", "\\htmlClass{x}{y}", "\\includegraphics{x.png}"]) {
    assert.doesNotMatch(renderMath(tex), /<a |<img |class="x"/, tex);
    assert.throws(() => renderMath(tex, { strict: true }), MarkdownError, tex);
  }
  assert.doesNotMatch(renderMath("\\url{x}"), /#[0-9a-f]{6}/i, "errors drawn in the text colour");
});

test("chemistry with \\ce", () => {
  assert.match(renderMath("\\ce{H2O}"), /<annotation encoding="application\/x-tex">\\ce\{H2O\}<\/annotation>/);
  assert.doesNotMatch(renderMath("\\ce{H2O}"), /th-math-error/);
});

/* ---------- Vietnamese typesetting ---------- */

test("no-break space after Câu/Hình/Bảng… before a number", () => {
  assert.equal(typeset("Câu 3. Xem Hình 1.2 và Bảng IV, bài 4."), `Câu${NBSP}3. Xem Hình${NBSP}1.2 và Bảng${NBSP}IV, bài${NBSP}4.`);
  assert.equal(typeset("Ví dụ 2"), `Ví dụ${NBSP}2`);
  // Only before a number, and only the whole word.
  assert.equal(typeset("Câu hỏi 3"), "Câu hỏi 3");
  assert.equal(typeset("Bàicâu 3"), "Bàicâu 3");
});

test("no-break space between a number and its unit", () => {
  assert.equal(typeset("dài 5 cm, nặng 2,5 kg, 30 °C, 45 %, 60 km/h"), `dài 5${NBSP}cm, nặng 2,5${NBSP}kg, 30${NBSP}°C, 45${NBSP}%, 60${NBSP}km/h`);
  assert.equal(typeset("5 m và 10 000 đồng"), `5${NBSP}m và 10 000${NBSP}đồng`);
  // A unit must end the word: "5 mét" and "3 mèo" are left alone.
  assert.equal(typeset("5 mét, 3 mèo, 2 giờ"), `5 mét, 3 mèo, 2${NBSP}giờ`);
});

test("typesetting reaches text, not code or math", () => {
  const html = renderMarkdown("Câu 1. `Câu 2` dài 5 cm $5 cm$");
  assert.match(html, new RegExp(`Câu${NBSP}1\\. <code>Câu 2</code> dài 5${NBSP}cm`));
  assert.match(html, /<annotation encoding="application\/x-tex">5 cm<\/annotation>/);
  assert.equal(renderMarkdown("Câu 1", { inline: true, typography: false }), "Câu 1");
});

test("decimal comma in math", () => {
  assert.equal(decimalCommaTex("x = 2,5 + 0,25"), "x = 2{,}5 + 0{,}25");
  assert.equal(decimalCommaTex("A(1; 2), f(x, y)"), "A(1; 2), f(x, y)");
  assert.match(renderMath("2,5"), /<mn>2,5<\/mn>/);
  assert.doesNotMatch(renderMath("2,5", { decimalComma: false }), /<mn>2,5<\/mn>/);
});

test("formatNumber: Vietnamese notation", () => {
  assert.equal(formatNumber(2.5), "2,5");
  assert.equal(formatNumber(0.25, { fractionDigits: 2 }), "0,25");
  assert.equal(formatNumber(1000), "1000");
  assert.equal(formatNumber(10000), `10${NNBSP}000`);
  assert.equal(formatNumber(1234567.5), `1${NNBSP}234${NNBSP}567,5`);
  assert.equal(formatNumber(-3.75), "\u22123,75");
  assert.throws(() => formatNumber(Number.NaN), TypeError);
});

test("never inserts soft hyphens; the stylesheet turns hyphenation off for Vietnamese", () => {
  assert.doesNotMatch(renderMarkdown("Nghiêng ngả trường thiên tiểu thuyết ".repeat(20)), /\u00ad|&shy;/);
  const css = readFileSync(new URL("../src/markdown.css", import.meta.url), "utf8");
  assert.match(css, /:lang\(vi\) \{\s*hyphens: manual;/);
  assert.match(css, /@import "katex\/dist\/katex.min.css";/);
});

test("pure: no Node built-ins, so it runs in the browser", () => {
  for (const f of ["index.js", "typeset.js"]) {
    const src = readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /from "node:|require\(|process\.|Buffer/, f);
  }
});
