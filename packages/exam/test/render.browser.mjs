/* Prints the reference exam with Chromium and checks the PDFs, and lays out
   the static web paper in Chromium to check the 4 / 2 / 1 choice columns.
   Needs Playwright's Chromium, so it is NOT part of `pnpm test`:

     pnpm --filter @thichhoc-org/exam test:pdf                              */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright";
import { openPrinter } from "@thichhoc-org/print";
import { ExamError, examHtml, renderExamPdf } from "../src/index.js";

const EXAMPLES = fileURLToPath(new URL("../examples/", import.meta.url));
const EXAMPLE = JSON.parse(readFileSync(new URL("toan-12-giua-ki-1.json", `file://${EXAMPLES}`), "utf8"));
const example = () => structuredClone(EXAMPLE);
const latin1 = (pdf) => Buffer.from(pdf).toString("latin1");

let printer;
before(async () => (printer = await openPrinter()));
after(() => printer?.close());

test("the paper: duplex pads to an even count, the sheet on a leaf of its own", async () => {
  const { pdf, pages, title, warnings } = await renderExamPdf(example(), "paper", { printer, baseDir: EXAMPLES });
  assert.equal(title, "Đề luyện tập giữa kỳ I");
  assert.equal(pages % 2, 0, `${pages} pages`);
  assert.equal(pages, 4, "2 pages of paper, the sheet, a blank back");
  assert.deepEqual(warnings, []);
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  assert.equal(doc.getSubject(), "Môn Toán · Lớp 12");
  for (const m of latin1(pdf).matchAll(/\/BaseFont \/(?:[A-Z]{6}\+)?([^\s/<>[\]]+)/g)) {
    assert.match(m[1], /^(BeVietnamPro|BricolageGrotesque|JetBrainsMono|KaTeX_)/, `only brand and KaTeX fonts: ${m[1]}`);
  }
});

test("without duplex or a sheet: one pass, no padding", async () => {
  const e = example();
  e.print = { answerSheet: false, duplex: false };
  const { pages } = await renderExamPdf(e, "paper", { printer, baseDir: EXAMPLES });
  assert.equal(pages, 2);
});

test("sheet, key and solutions", async () => {
  const sheet = await renderExamPdf(example(), "sheet", { printer, baseDir: EXAMPLES });
  assert.equal(sheet.pages, 1, "a short paper's sheet fits one page");
  assert.equal(sheet.title, "Phiếu trả lời — Đề luyện tập giữa kỳ I");
  const key = await renderExamPdf(example(), "key", { printer });
  assert.equal(key.pages, 1);
  const solutions = await renderExamPdf(example(), "solutions", { printer, baseDir: EXAMPLES });
  assert.ok(solutions.pages >= 2);
  assert.equal(solutions.title, "Đề luyện tập giữa kỳ I — Lời giải");
});

test("same exam → same bytes", async () => {
  const a = await renderExamPdf(example(), "paper", { printer, baseDir: EXAMPLES });
  const b = await renderExamPdf(example(), "paper", { printer, baseDir: EXAMPLES });
  assert.equal(Buffer.compare(Buffer.from(a.pdf), Buffer.from(b.pdf)), 0);
});

test("figures must be files beside the exam", async () => {
  const e = example();
  e.parts[0].questions[1].figures[0].src = "figures/missing.svg";
  await assert.rejects(renderExamPdf(e, "paper", { printer, baseDir: EXAMPLES }), (err) => err instanceof ExamError && /figures\/missing.svg" not found/.test(err.message));
  e.parts[0].questions[1].figures[0].src = "https://example.com/h.svg";
  await assert.rejects(renderExamPdf(e, "paper", { printer, baseDir: EXAMPLES }), /is a URL; download it beside the exam first/);
});

test("an invalid exam is refused before Chromium is asked", async () => {
  const e = example();
  delete e.parts[0].questions[0].choices;
  await assert.rejects(renderExamPdf(e, "paper", { printer }), /Câu 1\): missing "choices"/);
});

test("choices: 4 / 2 / 1 columns from rendered widths, never a wrapped cell", async () => {
  const e = example();
  const q = e.parts[0].questions[0];
  const wide = "W".repeat(14); // few characters, wide glyphs: a character count would say 4 columns
  e.parts[0].questions = [
    { ...q, n: 1, choices: ["$1$", "$2$", "$3$", "$4$"].map((text, i) => ({ key: "ABCD"[i], text })) },
    { ...q, n: 2, choices: [wide, "a", "b", "c"].map((text, i) => ({ key: "ABCD"[i], text })) },
    { ...q, n: 3, choices: ["Một phương án khá dài, có công thức $\\displaystyle\\int_0^1 x^2\\,dx = \\dfrac{1}{3}$ ở giữa câu", "b", "c", "d"].map((text, i) => ({ key: "ABCD"[i], text })) },
    { ...q, n: 4, choices: ["Một câu rất dài ".repeat(8), "b", "c", "d"].map((text, i) => ({ key: "ABCD"[i], text })) },
  ];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
    await page.setContent(examHtml(e, { fonts: false, theme: "light" }), { waitUntil: "load" });
    const read = () =>
      page.$$eval(".ex-choices", (lists) =>
        lists.map((l) => ({
          cols: l.dataset.cols,
          wrapped: [...l.children].some((c) => c.getBoundingClientRect().height > parseFloat(getComputedStyle(c).lineHeight) * 1.6),
        })),
      );
    const at800 = await read();
    assert.deepEqual(at800.map((l) => l.cols), ["4", "2", "1", "1"]);
    for (const l of at800.filter((x) => x.cols !== "1")) assert.equal(l.wrapped, false);
    // Narrower: the 4 drops to 2 or 1 on resize, still never wrapping.
    await page.setViewportSize({ width: 360, height: 900 });
    await page.waitForTimeout(100);
    const at360 = await read();
    assert.notEqual(at360[1].cols, "2");
    for (const l of at360.filter((x) => x.cols !== "1")) assert.equal(l.wrapped, false);
  } finally {
    await browser.close();
  }
});
