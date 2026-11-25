/* Prints the sample book with Chromium and checks the result: pages settle,
   chapters open on rectos, the colophon is the last (verso) page, running
   heads and folios land on the right pages, the cover is the size its spine
   says, with trim, bleed and fold marks. Needs Playwright's Chromium, so it
   is NOT part of `pnpm test`:

     pnpm --filter @thichhoc-org/book test:pdf                               */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { openPrinter } from "@thichhoc-org/print";
import { tokens } from "@thichhoc-org/tokens";
import { loadBook, pageTexts, regions, renderCover, renderInterior } from "../src/index.js";

const PT_PER_MM = 72 / 25.4;
const SAMPLE = new URL("../examples/ham-so", import.meta.url).pathname;
let printer;
let book;
let interior;
before(async () => {
  printer = await openPrinter();
  book = loadBook(SAMPLE);
  interior = await renderInterior(book, { printer, printReady: false });
});
after(() => printer?.close());

test("interior: settles, pieces start on their side, last page is the colophon", async () => {
  const { locations: at, pages, passes } = interior;
  assert.ok(passes <= 4, `${passes} passes`);
  for (const id of ["fm-title", "fm-toc", "fm-preface", "phan-1", "ham-so-bac-nhat", "ham-so-bac-hai", "bm-answers", "bm-index"]) {
    assert.equal(at[id].page % 2, 1, `${id} on a recto (page ${at[id].page})`);
  }
  assert.equal(at["bm-colophon"].page, pages);
  assert.equal(pages % 2, 0);
  const doc = await PDFDocument.load(interior.pdf);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width / PT_PER_MM - 170) < 0.5 && Math.abs(height / PT_PER_MM - 240) < 0.5);
});

test("interior: running heads and folios follow the content", () => {
  const { head, folio } = pageTexts(regions(book), interior.locations, interior.pages);
  const ch1 = interior.locations["ham-so-bac-nhat"].page;
  assert.equal(head[ch1 - 1], "", "no running head on a chapter opener");
  assert.equal(folio[ch1 - 1], String(ch1));
  assert.equal(head[ch1], "Chương 1 · Hàm số bậc nhất", "the chapter on the verso after the opener");
  assert.equal(folio[0], "", "no folio on the half title");
  assert.equal(folio[interior.pages - 1], "", "nor on the colophon");
});

test("cover: back + spine + front + bleed, trim box and the spine from the page count", async () => {
  const { pdf, geometry } = await renderCover(book, { printer, pages: 320 });
  const page = (await PDFDocument.load(pdf)).getPage(0);
  const trim = page.getTrimBox();
  const bleed = page.getBleedBox();
  assert.ok(Math.abs(trim.width / PT_PER_MM - geometry.width) < 0.05, `${trim.width / PT_PER_MM} vs ${geometry.width}`);
  assert.ok(Math.abs(trim.height / PT_PER_MM - 240) < 0.05);
  assert.ok(Math.abs((trim.x - bleed.x) / PT_PER_MM - tokens.print.bleed.value) < 0.01);
  assert.ok(geometry.spineText, "320 pages carry a spine title");
});
