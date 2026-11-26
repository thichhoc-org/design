/* Chromium: real PDFs from the samples — they print, the fonts the format
   asks for are embedded, the same input gives the same bytes. Not part of
   `pnpm test` (needs Playwright's Chromium), like @thichhoc-org/print's test:pdf. */
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { openDocumentPrinter } from "../src/index.js";

const example = (name) => readFileSync(new URL(`../examples/${name}`, import.meta.url), "utf8");
let printer;
before(async () => {
  printer = await openDocumentPrinter();
});
after(() => printer?.close());

const fontsOf = (pdf) => [...new Set([...Buffer.from(pdf).toString("latin1").matchAll(/\/BaseFont\s*\/([A-Z]{6}\+)?([^\s/<>\]]+)/g)].map((m) => m[2]))];

test("worksheet: one A4 page, brand faces embedded, deterministic", async () => {
  const a = await printer.render(example("phieu-hoc-tap.md"), { where: "phieu-hoc-tap.md" });
  const b = await printer.render(example("phieu-hoc-tap.md"), { where: "phieu-hoc-tap.md" });
  assert.equal(a.pages, 1);
  assert.equal(Buffer.compare(Buffer.from(a.pdf), Buffer.from(b.pdf)), 0);
  const doc = await PDFDocument.load(a.pdf);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 595.28) < 1 && Math.abs(height - 841.89) < 1, `${width}×${height}`);
  assert.equal(doc.getTitle(), "Phân số và số thập phân");
  assert.ok(fontsOf(a.pdf).some((f) => f.startsWith("BeVietnamPro")), fontsOf(a.pdf).join(", "));
});

test("official letter: Tinos (Times New Roman metrics) embedded, no brand face", async () => {
  const { pdf, pages } = await printer.render(example("cong-van.md"), { where: "cong-van.md" });
  assert.equal(pages, 1);
  const fonts = fontsOf(pdf);
  assert.ok(fonts.some((f) => f.startsWith("Tinos")), fonts.join(", "));
  assert.ok(!fonts.some((f) => f.startsWith("BeVietnamPro") || f.startsWith("Bricolage")), fonts.join(", "));
});

test("certificate: one A4 landscape page", async () => {
  const { pdf, pages } = await printer.render(example("giay-chung-nhan.md"), { where: "giay-chung-nhan.md" });
  assert.equal(pages, 1);
  const { width, height } = (await PDFDocument.load(pdf)).getPage(0).getSize();
  assert.ok(width > height && Math.abs(width - 841.89) < 1, `${width}×${height}`);
});

test("report: the cover is a page of its own", async () => {
  const { pages } = await printer.render(example("bao-cao.md"), { where: "bao-cao.md" });
  assert.equal(pages, 2);
});
