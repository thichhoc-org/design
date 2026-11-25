/* Unit tests that need no browser: ISBN and EAN-13, spine and gutter,
   the book Markdown (blocks, numbering, notes, index, references), page
   texts and blank pages, the web edition. The Chromium test is
   test/book.browser.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { tokens } from "@thichhoc-org/tokens";
import {
  BookError,
  IsbnError,
  blanksNeeded,
  bookMargins,
  coverGeometry,
  coverHtml,
  ean13CheckDigit,
  ean13Modules,
  ean13Svg,
  gutterExtra,
  indexGroups,
  interiorHtml,
  loadBook,
  pageRanges,
  pageTexts,
  parseBook,
  parseIsbn,
  readerHtml,
  regions,
  spineWidth,
} from "../src/index.js";

const SAMPLE = new URL("../examples/ham-so", import.meta.url).pathname;
const print = { target: "print", pageOf: () => "00", marginSide: () => "right" };

/* ---------- ISBN and EAN-13 ---------- */

test("ISBN-13: check digit, normalising, refusing typos", () => {
  assert.equal(ean13CheckDigit("978030640615"), 7); // ISBN 978-0-306-40615-7
  assert.equal(parseIsbn("ISBN 978-0-306-40615-7"), "9780306406157");
  assert.throws(() => parseIsbn("978-0-306-40615-8"), IsbnError);
  assert.throws(() => parseIsbn("0-306-40615-2"), IsbnError); // ISBN-10
  assert.throws(() => parseIsbn("123-0-306-40615-7"), IsbnError);
});

/* An independent decode: R codes are the complements of L codes, G codes the
   reverse of R codes (GS1); read the symbol back and recompute the digits. */
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const flip = (s) => [...s].map((c) => (c === "1" ? "0" : "1")).join("");
const R = L.map(flip);
const G = R.map((s) => [...s].reverse().join(""));
const FIRST = { LLLLLL: 0, LLGLGG: 1, LLGGLG: 2, LLGGGL: 3, LGLLGG: 4, LGGLLG: 5, LGGGLL: 6, LGLGLG: 7, LGLGGL: 8, LGGLGL: 9 };
function decode(m) {
  assert.equal(m.length, 95);
  assert.equal(m.slice(0, 3), "101");
  assert.equal(m.slice(45, 50), "01010");
  assert.equal(m.slice(92), "101");
  let parity = "";
  let left = "";
  for (let i = 0; i < 6; i++) {
    const c = m.slice(3 + 7 * i, 10 + 7 * i);
    if (L.includes(c)) (parity += "L"), (left += L.indexOf(c));
    else if (G.includes(c)) (parity += "G"), (left += G.indexOf(c));
    else assert.fail(`bad left code ${c}`);
  }
  let right = "";
  for (let i = 0; i < 6; i++) right += R.indexOf(m.slice(50 + 7 * i, 57 + 7 * i));
  return `${FIRST[parity]}${left}${right}`;
}

test("EAN-13: the modules decode back to the ISBN", () => {
  for (const isbn of ["9786040000002", "9780306406157", "9791234567896"]) {
    assert.equal(decode(ean13Modules(isbn)), isbn);
  }
});

test("EAN-13 SVG: sized in mm at 100 %, quiet zones, digits, accessible", () => {
  const svg = ean13Svg("978-604-0-00000-2");
  const module = tokens.print["barcode-module"].value;
  assert.match(svg, new RegExp(`width="${+(113 * module).toFixed(3)}mm"`)); // 11 + 95 + 7 modules
  assert.match(svg, /role="img" aria-label="ISBN 9786040000002"/);
  assert.equal((svg.match(/<text /g) ?? []).length, 13);
  assert.throws(() => ean13Svg("9786040000002", { magnification: 0.5 }), IsbnError);
});

/* ---------- geometry ---------- */

test("spine: leaves × caliper + allowance, rounded up to 0.1 mm", () => {
  const c = tokens.print["paper-caliper"].value;
  const a = tokens.print["spine-allowance"].value;
  assert.equal(spineWidth(240), Math.ceil((120 * c + a) * 10) / 10);
  assert.equal(spineWidth(241), spineWidth(242), "an odd page count still needs a whole leaf");
  assert.equal(spineWidth(200, { caliper: 0.065, allowance: 0.4 }), 6.9);
  assert.throws(() => spineWidth(0), BookError);
});

test("cover: back + spine + front, folds at the spine edges, spine text from a minimum width", () => {
  const g = coverGeometry("book", 320);
  assert.equal(g.width, +(2 * 170 + g.spine).toFixed(2));
  assert.deepEqual(g.folds, [170, +(170 + g.spine).toFixed(2)]);
  assert.equal(g.spineText, g.spine >= tokens.print["spine-text-min"].value);
  assert.equal(coverGeometry("book", 24).spineText, false);
});

test("gutter: the inside margin grows with the page count", () => {
  const step = tokens.print["book-gutter-step"].value;
  assert.equal(gutterExtra(96), 0);
  assert.equal(gutterExtra(100), 0);
  assert.equal(gutterExtra(101), step);
  assert.equal(gutterExtra(320), 3 * step);
  assert.deepEqual(bookMargins("book", 320), [20, 16, 22, 20 + 3 * step]);
  assert.throws(() => bookMargins("slide"), BookError);
});

/* ---------- the book Markdown ---------- */

const mini = (files, config = {}) =>
  parseBook({ title: "Sách", authors: ["A"], chapters: Object.keys(files), ...config }, { read: (f) => files[f] });

test("chapter: numbered sections and blocks, ids, run-in labels", () => {
  const book = mini({
    "c1.md": [
      "# Mở đầu {#mo-dau}",
      "## Một",
      "::: definition #dn Số chẵn",
      "Số chia hết cho $2$.",
      ":::",
      "::: theorem",
      "Định lý.",
      ":::",
      "::: definition",
      "Hai.",
      ":::",
      "## Hai {#hai}",
      "::: example Tính",
      "Đề.",
      "::: solution",
      "Giải.",
      ":::",
      ":::",
      "Xem [@dn] và [@hai, trang].",
    ].join("\n"),
  });
  const [c] = book.chapters;
  assert.equal(c.id, "mo-dau");
  assert.deepEqual(c.sections.map((s) => [s.id, s.number]), [["mo-dau-1", "1.1"], ["hai", "1.2"]]);
  const html = interiorHtml(book, { ...print, pageOf: (id) => ({ hai: 7 })[id] ?? "00" });
  assert.match(html, /<div class="bk-definition" id="dn">\n<p><span class="bk-label">Định nghĩa 1\.1 <span class="bk-label-title">\(Số chẵn\)<\/span>\.<\/span> Số chia hết/);
  assert.match(html, /Định lý 1\.1\./);
  assert.match(html, /Định nghĩa 1\.2\./, "each kind has its own counter");
  assert.match(html, /Ví dụ 1\.1 <span class="bk-label-title">\(Tính\)/);
  assert.match(html, /<span class="bk-label">Lời giải\.<\/span> Giải\./);
  assert.match(html, /<a class="bk-ref" href="#dn">Định&nbsp;nghĩa&nbsp;1\.1<\/a>/);
  assert.match(html, /<a class="bk-ref" href="#hai">Mục&nbsp;1\.2<\/a> \(trang&nbsp;<span class="bk-pg">7<\/span>\)/);
});

test("exercises and answers: numbered per chapter, answers collected at the back", () => {
  const book = mini({
    "c1.md": "# A\n::: exercises\n1. Một.\n2. Hai\n   tiếp.\n:::\n::: answers\n2. Đáp hai.\n:::\n::: exercises\n1. Ba.\n:::",
  });
  const html = interiorHtml(book, { ...print, answersShown: true });
  assert.match(html, /<li id="chuong-1-bai-2"><p><span class="bk-label">Bài 1\.2\.<\/span> Hai\ntiếp\.<\/p>/);
  assert.match(html, /<li id="chuong-1-bai-3">/, "numbering continues across blocks");
  assert.match(html, /<section class="bk-answers th-recto" id="bm-answers">/);
  assert.match(html, /<a class="bk-label" href="#chuong-1-bai-2">Bài 1\.2<\/a>/);
  assert.doesNotMatch(html, /Bài 1\.1<\/a>/, "only answered exercises appear in the answers");
  assert.throws(() => mini({ "c.md": "# A\n::: answers\n1. x\n:::" }), BookError);
  assert.throws(() => mini({ "c.md": "# A\n::: exercises\n1. x\n:::\n::: answers\n2. y\n:::" }), /no exercise 2/);
});

test("notes: numbered per chapter, printed at its end with the page of the reference", () => {
  const book = mini({ "c1.md": "# A\nCâu[^x] và câu[^y].\n\n[^x]: Ghi chú một.\n[^y]: Hai\n    dòng." });
  const html = interiorHtml(book, { ...print, pageOf: (id) => (id.includes("noteref") ? 3 : "00") });
  assert.match(html, /<sup class="bk-noteref" id="chuong-1-noteref-1"><a href="#chuong-1-note-1">1<\/a><\/sup>/);
  assert.match(html, /<li id="chuong-1-note-2">Hai dòng\. <a class="bk-back" href="#chuong-1-noteref-2">\(tr\.&nbsp;<span class="bk-pg">3<\/span>\)<\/a><\/li>/);
  assert.throws(() => mini({ "c.md": "# A\nx[^z]" }), /no definition/);
  assert.throws(() => mini({ "c.md": "# A\nx\n\n[^z]: y" }), /never referenced/);
});

test("index: terms outside code and math, Vietnamese order and letters, page ranges", () => {
  const book = mini({ "c1.md": "# A\n{{Đường thẳng}} và {{ánh xạ}}, `{{code}}`, $x^{{2}}$, {{ấn => Ấn định}}, {{biến}}." });
  assert.deepEqual(book.index.map((e) => e.entry), ["đường thẳng", "ánh xạ", "Ấn định", "biến"]);
  const groups = indexGroups(book.index, () => 4);
  assert.deepEqual(groups.map((g) => g.letter), ["A", "Â", "B", "Đ"]);
  assert.equal(pageRanges([3, 7, 8, 9, 9, 12, 13]), "3, 7–9, 12, 13");
  assert.equal(pageRanges(["00", null]), "");
});

test("errors name the file and line", () => {
  assert.throws(() => mini({ "c.md": "# A\n::: lemma\nx\n:::" }), (e) => e instanceof BookError && /c\.md:2: unknown block "::: lemma"/.test(e.message));
  assert.throws(() => mini({ "c.md": "# A\n::: note\nx" }), /never closed/);
  assert.throws(() => mini({ "c.md": "Không có tiêu đề" }), /starts with its title/);
  assert.throws(() => mini({ "c.md": "# A\n## B {#x}\n## C {#x}" }), /used twice/);
  assert.throws(() => interiorHtml(mini({ "c.md": "# A\n[@khong-co]" }), print), /does not exist/);
  assert.throws(() => mini({ "c.md": "# A" }, { format: "slide" }), BookError);
});

/* ---------- pages ---------- */

test("running heads and folios: chapter on versos, current section on rectos, none on openers and blanks", () => {
  const list = [
    { id: "a", side: "recto" },
    { id: "c", side: "recto", verso: "Chương 1 · A", recto: "sections", sections: [{ id: "s1", number: "1.1", title: "Một" }, { id: "s2", number: "1.2", title: "*Hai*" }], fallback: "A", folio: true, opener: true },
  ];
  const at = { a: { page: 1 }, "a-end": { page: 1 }, c: { page: 3 }, "c-end": { page: 6 }, s1: { page: 3 }, s2: { page: 5 } };
  const { head, folio } = pageTexts(list, at, 6);
  assert.deepEqual(head, ["", "", "", "Chương 1 · A", "1.2 Hai", "Chương 1 · A"]);
  assert.deepEqual(folio, ["", "", "3", "4", "5", "6"]);
});

test("blank pages: one pass puts every region on its side", () => {
  const list = [{ id: "a" }, { id: "b", side: "recto" }, { id: "c", side: "recto" }, { id: "d", side: "verso" }];
  // Without blanks: a 1, b 2, c 4, d 6 → b to 3, c to 5, d to 7, then 8.
  const need = blanksNeeded(list, { a: { page: 1 }, b: { page: 2 }, c: { page: 4 }, d: { page: 6 } });
  assert.deepEqual([...need], ["b", "d"]);
  // The next pass had those blanks: a 1, b 3, c 5, d 8 → the same blanks.
  assert.deepEqual([...blanksNeeded(list, { a: { page: 1 }, b: { page: 3 }, c: { page: 5 }, d: { page: 8 } }, need)], ["b", "d"]);
});

/* ---------- the sample ---------- */

test("the sample book parses whole, and every element kind is used", () => {
  const book = loadBook(SAMPLE);
  assert.equal(book.chapters.length, 2);
  assert.ok(book.hasAnswers && book.hasIndex);
  const html = interiorHtml(book, { ...print, answersShown: true });
  for (const cls of ["bk-objectives", "bk-summary", "bk-note", "bk-tip", "bk-definition", "bk-theorem", "bk-example", "bk-solution", "bk-figure", "bk-table", "bk-listing", "bk-exercises", "bk-margin", "bk-notes", "bk-noteref", "bk-ix", "bk-ref", "bk-toc", "bk-copyright", "bk-colophon", "bk-part", "bk-index"]) {
    assert.ok(new RegExp(`class="(?:[^"]* )?${cls}[ "]`).test(html), cls);
  }
  assert.match(coverHtml(book, coverGeometry("book", 240)), /class="th-ean13"/);
  const regionIds = regions(book).map((r) => r.id);
  assert.deepEqual(regionIds.slice(0, 5), ["fm-half", "fm-title", "fm-copyright", "fm-toc", "fm-preface"]);
});

test("web edition: same content, no page numbers, no index, no half title", () => {
  const html = readerHtml(loadBook(SAMPLE));
  assert.match(html, /^<article class="bk-reader" lang="vi">/);
  assert.doesNotMatch(html, /bk-pg|bk-toc-page|bk-index|bk-half-title|bk-end/);
  assert.match(html, /<a class="bk-back" href="#ham-so-bac-nhat-noteref-1">\(quay lại\)<\/a>/);
  assert.match(html, /<a class="bk-ref" href="#dl-dong-bien">Định&nbsp;lý&nbsp;1\.1<\/a>(?! \()/);
});
