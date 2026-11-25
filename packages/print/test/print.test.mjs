/* Unit tests that need no browser: page rules, document assembly and the
   pdf-lib finishing step. The Chromium smoke test is test/pdf.browser.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, PDFName } from "pdf-lib";
import { tokens } from "@thichhoc-org/tokens";
import { FORMATS, PrintError, buildDocument, pageCss, pageGeometry, titleOf } from "../src/index.js";
import { PT_PER_MM, finishPdf } from "../src/finish.js";

test("every token page size is a format", () => {
  assert.deepEqual(FORMATS, Object.keys(tokens.page));
  assert.ok(FORMATS.includes("a4") && FORMATS.includes("book") && FORMATS.includes("slide"));
});

test("@page: size and margins come from the tokens", () => {
  const css = pageCss({ format: "a4" });
  assert.match(css, /size: 210mm 297mm;/);
  assert.match(css, /margin: 18mm 15mm 18mm 15mm;/);
  // Default footer: Trang x/y, bottom right.
  assert.match(css, /@bottom-right \{ content: "Trang " counter\(page\) "\/" counter\(pages\);/);
  // Slides have no footer by default.
  assert.doesNotMatch(pageCss({ format: "slide" }), /counter\(page\)/);
  assert.doesNotMatch(pageCss({ footer: null }), /counter\(page\)/);
});

test("@page: running heads, first page and duplex", () => {
  const css = pageCss({ header: { left: "thichhoc.com", right: 'Mã "đề" 101' }, firstPage: { header: null }, duplex: true, format: "book" });
  assert.match(css, /@top-left \{ content: "thichhoc.com";/);
  assert.match(css, /@top-right \{ content: "Mã \\"đề\\" 101";/);
  // Left-hand pages: inside and outside swap, so do the slots.
  assert.match(css, /@page :left \{\n  margin: 20mm 20mm 22mm 16mm;\n  @top-left \{ content: "Mã/);
  assert.match(css, /@page :first \{\n  @top-left \{ content: none;/);
});

test("print-ready: the page grows by the bleed, the text block does not move", () => {
  const plain = pageGeometry("book");
  const ready = pageGeometry("book", { printReady: true });
  const b = tokens.print.bleed.value;
  assert.equal(ready.width, plain.width + 2 * b);
  assert.equal(ready.margin.top, plain.margin.top + b);
  assert.match(pageCss({ format: "book", printReady: true }), /size: 176mm 246mm;[\s\S]*--th-bleed: 3mm;/);
  assert.throws(() => pageGeometry("letter"), PrintError);
});

test("document: a fragment gets a full document with lang, title and the base styles", () => {
  const { html, title, lang } = buildDocument("<h1>Đề &amp; đáp án</h1><p>x</p>");
  assert.equal(title, "Đề & đáp án");
  assert.equal(lang, "vi");
  assert.match(html, /^<!doctype html>\n<html lang="vi">/);
  assert.match(html, /<title>Đề &amp; đáp án<\/title>/);
  assert.match(html, /@font-face \{ font-family: "Be Vietnam Pro"; src: url\("\/_thichhoc-print\/fonts\/BeVietnamPro-Regular.ttf"\)/);
  assert.match(html, /url\(\/_thichhoc-print\/katex\/fonts\/KaTeX_Main-Regular.woff2\)/);
  assert.match(html, /--pt-body: 10.5pt;/);
  assert.doesNotMatch(html, /<script/);
});

test("document: in a full document the engine's styles come first, its own win", () => {
  const { html, lang } = buildDocument('<!doctype html><html lang="en"><head><title>T</title><style>h1{color:red}</style></head><body><h1>x</h1></body></html>');
  assert.equal(lang, "en");
  assert.ok(html.indexOf('data-thichhoc-print="base"') < html.indexOf("h1{color:red}"));
  assert.equal((html.match(/<title>/g) ?? []).length, 1);
});

test("document: Markdown is rendered server-side, sanitised, strict about math", () => {
  const { html, title } = buildDocument({ markdown: "# Câu 1\n\n$x^2$ <script>x</script>" });
  assert.equal(title, "Câu 1", "no-break spaces become plain spaces in the PDF title");
  assert.match(html, /<article class="th-doc">/);
  assert.match(html, /<math /);
  assert.doesNotMatch(html, /<script>x/);
  assert.throws(() => buildDocument({ markdown: "# T\n\n$\\frac{$" }), /math/);
});

test("document: a template's extra fonts are declared and served by the engine", () => {
  const { html } = buildDocument("<h1>Công văn</h1>", {
    fonts: [
      { family: "Tinos", file: "/x/Tinos-Regular.ttf" },
      { family: "Tinos", file: "/x/Tinos-Bold.ttf", weight: 700, style: "italic" },
    ],
  });
  assert.match(html, /@font-face \{ font-family: "Tinos"; src: url\("\/_thichhoc-print\/extra-fonts\/0\/Tinos-Regular\.ttf"\); font-weight: 400; font-style: normal;/);
  assert.match(html, /extra-fonts\/1\/Tinos-Bold\.ttf"\); font-weight: 700; font-style: italic;/);
  assert.doesNotMatch(buildDocument("<h1>x</h1>").html, /extra-fonts/);
  assert.throws(() => buildDocument("<h1>x</h1>", { fonts: [{ family: "X" }] }), PrintError);
});

test("document: a PDF needs a title", () => {
  assert.throws(() => buildDocument("<p>x</p>"), PrintError);
  assert.equal(titleOf("<p>x</p>", "Given"), "Given");
});

/* ---------- finishing ---------- */

async function chromiumLikePdf(pages, [w, h]) {
  const doc = await PDFDocument.create({ updateMetadata: false });
  for (let i = 0; i < pages; i++) doc.addPage([w * PT_PER_MM, h * PT_PER_MM]).drawText(`${i + 1}`, { x: 50, y: 50 });
  doc.setCreationDate(new Date());
  doc.setModificationDate(new Date());
  return doc.save();
}

test("finish: metadata set, dates stripped, same input → same bytes", async () => {
  const raw = await chromiumLikePdf(2, [210, 297]);
  const o = { title: "Đề kiểm tra", lang: "vi", producer: "test", keywords: ["toán"] };
  const a = await finishPdf(raw, o);
  const b = await finishPdf(raw, o);
  assert.equal(a.pages, 2);
  assert.deepEqual(a.pdf, b.pdf);
  const doc = await PDFDocument.load(a.pdf, { updateMetadata: false });
  assert.equal(doc.getTitle(), "Đề kiểm tra");
  assert.equal(doc.getAuthor(), "thichhoc.com");
  assert.equal(doc.getCreationDate(), undefined);
  assert.equal(doc.getModificationDate(), undefined);
  assert.equal(doc.catalog.get(PDFName.of("Lang")).decodeText(), "vi");
  const dated = await finishPdf(raw, { ...o, date: new Date("2026-11-26T00:00:00Z") });
  assert.equal((await PDFDocument.load(dated.pdf)).getCreationDate().toISOString(), "2026-11-26T00:00:00.000Z");
});

test("finish: print-ready adds a slug, bleed and trim boxes", async () => {
  const g = pageGeometry("book", { printReady: true });
  const raw = await chromiumLikePdf(1, [g.width, g.height]);
  const { pdf } = await finishPdf(raw, { title: "Sách", lang: "vi", producer: "test", printReady: g });
  const page = (await PDFDocument.load(pdf)).getPage(0);
  const mm = (v) => Math.round((v / PT_PER_MM) * 100) / 100;
  const box = (r) => [r.x, r.y, r.width, r.height].map(mm);
  const slug = tokens.print["crop-mark-offset"].value + tokens.print["crop-mark-length"].value;
  assert.deepEqual(box(page.getTrimBox()), [slug, slug, 170, 240]);
  assert.deepEqual(box(page.getBleedBox()), [slug - 3, slug - 3, 176, 246]);
  assert.deepEqual(box(page.getMediaBox()), [0, 0, 170 + 2 * slug, 240 + 2 * slug]);
});

/* ---------- page text, custom formats, locations ---------- */

test("@page: pageText gives each page its own margin text", () => {
  const css = pageCss({ format: "book", duplex: true, header: { right: "{head}" }, footer: { right: "{folio}" }, pageText: { head: ["", 'Chương "1"'], folio: ["", "2"] } });
  assert.match(css, /@counter-style th-page-text-head \{ system: fixed 1; symbols: "" "Chương \\"1\\""; fallback: th-page-text-none; \}/);
  assert.match(css, /@top-right \{ content: counter\(page, th-page-text-head\);/);
  assert.match(css, /@counter-style th-page-text-none \{ system: cyclic; symbols: ""; \}/);
  // A {name} that is not in pageText stays literal text, as before.
  assert.match(pageCss({ header: { left: "{head}" } }), /@top-left \{ content: "\{head\}";/);
  assert.throws(() => pageCss({ pageText: { Page: [] } }), PrintError);
  assert.throws(() => pageCss({ pageText: { page: [] } }), PrintError);
});

test("custom format: a computed page size (a book cover)", () => {
  const g = pageGeometry({ width: 352.4, height: 240 }, { printReady: true });
  assert.equal(g.format, "custom");
  assert.deepEqual(g.trim, { width: 352.4, height: 240 });
  assert.equal(g.margin.top, 3);
  assert.match(pageCss({ format: { width: 352.4, height: 240 }, footer: null }), /size: 352.4mm 240mm;\n  margin: 0mm 0mm 0mm 0mm;/);
  assert.throws(() => pageGeometry({ width: 0, height: 10 }), PrintError);
});

test("finish: locations come from the named destinations, in mm from the page area's corner", async () => {
  const g = pageGeometry("book", { printReady: true });
  const doc = await PDFDocument.create({ updateMetadata: false });
  const pages = [0, 1].map(() => doc.addPage([g.width * PT_PER_MM, g.height * PT_PER_MM]));
  const h = g.height * PT_PER_MM;
  const dests = doc.context.obj({});
  // Chromium: [page /XYZ x y 0], y from the bottom.
  dests.set(PDFName.of("chuong-1"), doc.context.obj([pages[1].ref, PDFName.of("XYZ"), 23 * PT_PER_MM, h - 33 * PT_PER_MM, 0]));
  dests.set(PDFName.of("m#C3#BAc"), doc.context.obj([pages[0].ref, PDFName.of("XYZ"), 3 * PT_PER_MM, h - 3 * PT_PER_MM, 0]));
  doc.catalog.set(PDFName.of("Dests"), dests);
  const { locations } = await finishPdf(await doc.save(), { title: "Sách", lang: "vi", producer: "test", locate: true, printReady: g });
  assert.deepEqual(locations["chuong-1"], { page: 2, x: 23, y: 33 });
  assert.deepEqual(locations["múc"], { page: 1, x: 3, y: 3 });
  assert.equal((await finishPdf(await doc.save(), { title: "Sách", lang: "vi", producer: "test" })).locations, undefined);
});
