/* Prints real documents with Chromium and checks the PDFs: page count and
   size, metadata, embedded brand fonts, no system-font fallback, running
   footers, print-ready boxes, and byte-for-byte determinism.
   Needs Playwright's Chromium, so it is NOT part of `pnpm test`:

     pnpm --filter @thichhoc-org/print test:pdf                            */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PDFDocument, PDFName } from "pdf-lib";
import { PrintError, openPrinter, printSettled } from "../src/index.js";
import { PT_PER_MM } from "../src/finish.js";

const EXAMPLE = readFileSync(new URL("../examples/phieu-hoc-tap.md", import.meta.url), "utf8");
const latin1 = (pdf) => Buffer.from(pdf).toString("latin1");
const fontsOf = (pdf) => [...new Set([...latin1(pdf).matchAll(/\/BaseFont \/(?:[A-Z]{6}\+)?([^\s/<>\[\]]+)/g)].map((m) => m[1]))];

let printer;
before(async () => (printer = await openPrinter()));
after(() => printer?.close());

test("the example worksheet: A4, metadata, tagged, fonts embedded", async () => {
  const { pdf, pages, title } = await printer.print({ markdown: EXAMPLE }, { keywords: ["toán", "lớp 12"], subject: "Phiếu học tập" });
  assert.equal(title, "Phiếu học tập — Hàm số bậc ba");
  assert.equal(pages, 1);

  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  assert.equal(doc.getPageCount(), 1);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width / PT_PER_MM - 210) < 0.5 && Math.abs(height / PT_PER_MM - 297) < 0.5, `${width} × ${height} pt`);
  assert.equal(doc.getTitle(), title);
  assert.equal(doc.getAuthor(), "thichhoc.com");
  assert.equal(doc.getSubject(), "Phiếu học tập");
  assert.equal(doc.getKeywords(), "toán lớp 12");
  assert.match(doc.getProducer(), /^@thichhoc-org\/print \S+ \(Chromium \d+/);
  assert.equal(doc.getCreationDate(), undefined);
  assert.equal(doc.catalog.get(PDFName.of("Lang")).decodeText(), "vi");
  assert.ok(doc.catalog.get(PDFName.of("StructTreeRoot")), "tagged PDF");

  const fonts = fontsOf(pdf);
  for (const face of ["BeVietnamPro-Regular", "BeVietnamPro-SemiBold", "KaTeX_Main-Regular", "KaTeX_Math-Italic"]) {
    assert.ok(fonts.includes(face), `${face} embedded (got ${fonts.join(", ")})`);
  }
  // The display face is a variable font: Chromium embeds it as a Type 3 font
  // (glyph outlines, named in /Name rather than /BaseFont). See docs/print.md.
  assert.match(latin1(pdf), /\/Subtype \/Type3[\s\S]*?BricolageGrotesque|BricolageGrotesque[\s\S]*?\/Subtype \/Type3/, "display face embedded");
  for (const f of fonts) assert.match(f, /^(BeVietnamPro|BricolageGrotesque|JetBrainsMono|KaTeX_)/, `only brand and KaTeX fonts: ${f}`);
  // Every embedded font is a subset.
  for (const m of latin1(pdf).matchAll(/\/BaseFont \/(\S+)/g)) assert.match(m[1], /^[A-Z]{6}\+/, m[1]);
});

test("same input → same bytes", async () => {
  const a = await printer.print({ markdown: EXAMPLE });
  const b = await printer.print({ markdown: EXAMPLE });
  assert.equal(Buffer.compare(Buffer.from(a.pdf), Buffer.from(b.pdf)), 0);
});

test("long documents paginate; a named page changes the page size", async () => {
  const paras = Array.from({ length: 80 }, (_, i) => `<p>Đoạn ${i + 1}: Nghiêng ngả, người, hưởng, ữ, ặ — những dấu chồng của tiếng Việt.</p>`).join("");
  const html = `<h1>Tài liệu dài</h1>${paras}<section class="ngang"><h2>Bảng ngang</h2></section>`;
  const css = "@page ngang { size: 297mm 210mm; } .ngang { page: ngang; }";
  const { pdf, pages } = await printer.print({ html }, { css, header: { left: "thichhoc.com" }, format: "a5" });
  assert.ok(pages >= 3, `${pages} pages`);
  const doc = await PDFDocument.load(pdf);
  const last = doc.getPage(pages - 1).getSize();
  assert.ok(last.width > last.height, "the named page is landscape");
  const first = doc.getPage(0).getSize();
  assert.ok(Math.abs(first.width / PT_PER_MM - 148) < 0.5, "A5");
});

test("print-ready: crop marks outside the bleed, boxes set", async () => {
  const { pdf } = await printer.print({ markdown: EXAMPLE }, { format: "book", printReady: true });
  const page = (await PDFDocument.load(pdf)).getPage(0);
  const trim = page.getTrimBox();
  const bleed = page.getBleedBox();
  assert.ok(Math.abs(trim.width / PT_PER_MM - 170) < 0.01 && Math.abs(trim.height / PT_PER_MM - 240) < 0.01);
  assert.ok(Math.abs((trim.x - bleed.x) / PT_PER_MM - 3) < 0.01, "3 mm bleed");
  assert.ok(page.getMediaBox().width > bleed.width, "slug for the marks");
});

test("a missing figure fails the print", async () => {
  await assert.rejects(printer.print("<h1>T</h1><img src='hinh-1.svg' alt='Hình 1'>"), (e) => e instanceof PrintError && /not found: hinh-1.svg/.test(e.message));
});

test("the network is never reached", async () => {
  await assert.rejects(printer.print("<h1>T</h1><img src='https://example.com/x.png' alt='x'>"), /never the network/);
});

test("a character missing from the brand fonts fails instead of falling back", async () => {
  await assert.rejects(printer.print("<h1>T</h1><p>汉字</p>"), /fell back to the system font/);
});

test("png: the first page at the format's raster size", async () => {
  const html = `<div style="width:100vw;height:100vh;background:var(--accent)"><h1 style="margin:0;color:var(--on-accent)">Bìa</h1></div>`;
  const { png, width, height } = await printer.png({ html }, { format: "slide", margin: [0, 0, 0, 0] });
  assert.deepEqual([width, height], [1920, 1080]);
  const buf = Buffer.from(png);
  assert.equal(buf.toString("latin1", 1, 4), "PNG");
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1920, 1080]);
});

test("inspect: the template's own checks fail the print", async () => {
  await assert.rejects(
    printer.print("<h1>Tràn</h1>", { inspect: () => ["slide 1 overflows"] }),
    (e) => e instanceof PrintError && e.problems.includes("slide 1 overflows"),
  );
  await assert.rejects(
    printer.png("<h1>Tràn</h1>", { format: "slide", inspect: () => [`only ${document.querySelectorAll("h1").length} heading`] }),
    (e) => e instanceof PrintError && e.problems[0] === "only 1 heading",
  );
});

test("locate + printSettled: a contents line quotes the page its chapter starts on", async () => {
  const chapters = [1, 2, 3].map((n) => `<section id="c${n}" style="break-before: page"><h2>Chương ${n}</h2>${"<p>Nghiêng ngả, người, hưởng.</p>".repeat(n * 40)}</section>`).join("");
  const build = (found) => ({
    source: `<h1>Mục lục</h1><p class="toc">${[1, 2, 3].map((n) => `<a href="#c${n}">Chương ${n}</a> <span>${found?.[`c${n}`]?.page ?? "00"}</span>`).join("<br>")}</p>${chapters}`,
    options: { format: "a5", header: { right: "{head}" }, pageText: { head: found ? Array.from({ length: 30 }, (_, i) => `H${i + 1}`) : [] } },
  });
  const result = await printSettled(printer, build);
  assert.equal(result.passes, 2);
  const { c1, c2, c3 } = result.locations;
  assert.equal(c1.page, 2);
  assert.ok(c2.page > c1.page && c3.page > c2.page);
  assert.ok(c1.y < 10 && c1.x === 0, `near the top-left of the page area: ${JSON.stringify(c1)}`);
});

test("prepare runs in the page before printing, with the fonts loaded", async () => {
  // The page has no script of its own; the template's layout pass may still
  // measure and change it. Here it adds a second page.
  const prepare = () => {
    const p = document.createElement("p");
    p.className = "th-page-break";
    p.textContent = `Rộng ${document.querySelector("h1").getBoundingClientRect().width > 0 ? "đo được" : "0"}`;
    document.body.append(p);
  };
  const { pages } = await printer.print("<h1>Đề</h1>", { prepare });
  assert.equal(pages, 2);
});
