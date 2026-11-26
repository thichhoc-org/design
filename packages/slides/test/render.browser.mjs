/* Real PDFs and PNGs with Chromium, through @thichhoc-org/print: page count and
   size, determinism, and the slide checks (text that does not fit, text
   under the 28 px floor). Needs Playwright's Chromium, so it is NOT part of
   `pnpm test`:

     pnpm --filter @thichhoc-org/slides test:render                          */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { PDFDocument } from "pdf-lib";
import { DeckError, loadDeck, openExporter, parseDeck } from "../src/index.js";

const LESSON = fileURLToPath(new URL("../examples/bai-giang-luc-hap-dan/deck.md", import.meta.url));
const PT_PER_MM = 72 / 25.4;
let ex;
before(async () => (ex = await openExporter()));
after(() => ex?.close());

test("the lesson deck: one page per slide, an exercise twice, the slide page size, same bytes twice", async () => {
  const { deck, baseDir } = loadDeck(LESSON);
  const { pdf, pages, title } = await ex.pdf(deck, { baseDir });
  const exercises = deck.slides.filter((s) => s.answer != null).length;
  assert.equal(title, "Lực hấp dẫn");
  assert.equal(pages, deck.slides.length + exercises);
  const doc = await PDFDocument.load(pdf);
  for (const p of doc.getPages()) {
    const { width, height } = p.getSize();
    assert.ok(Math.abs(width / PT_PER_MM - 338.67) < 0.5 && Math.abs(height / PT_PER_MM - 190.5) < 0.5, `${width} × ${height}`);
  }
  const again = await ex.pdf(deck, { baseDir });
  assert.equal(Buffer.compare(Buffer.from(pdf), Buffer.from(again.pdf)), 0);
  const handout = await ex.pdf(deck, { baseDir, answers: false });
  assert.equal(handout.pages, deck.slides.length);
});

test("one slide as a 1920 × 1080 PNG", async () => {
  const { deck, baseDir } = loadDeck(LESSON);
  const png = Buffer.from(await ex.png(deck, 12, { baseDir }));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1920, 1080]);
  await assert.rejects(ex.png(deck, 99, { baseDir }), DeckError);
});

test("a slide that does not fit is refused, with its number", async () => {
  const items = Array.from({ length: 14 }, (_, i) => `- Ý thứ ${i + 1} của một trang chiếu quá dài`).join("\n");
  const deck = parseDeck(`---\ntitle: Thử\n---\n# Bìa\n---\n## Quá dài\n${items}\n`);
  await assert.rejects(ex.pdf(deck), (e) => e.name === "PrintError" && e.problems.some((p) => /^slide 2: the content is \d+ px too tall/.test(p)));
});

test("a code line that runs off the side is refused", async () => {
  const deck = parseDeck(`---\ntitle: Thử\n---\n# Bìa\n---\n## Mã\n\`\`\`js\nconst x = ${"a + ".repeat(60)}1;\n\`\`\`\n`);
  await assert.rejects(ex.png(deck, 2), (e) => e.problems?.some((p) => /slide 2: a code line is too wide/.test(p)));
});

test("a missing image fails", async () => {
  const deck = parseDeck(`---\ntitle: Thử\n---\n# Bìa\n---\n![Ảnh không có](khong-co.png)\n`);
  await assert.rejects(ex.pdf(deck, { baseDir: dirname(LESSON) }), (e) => e.problems?.some((p) => /not found: khong-co\.png/.test(p)));
});
