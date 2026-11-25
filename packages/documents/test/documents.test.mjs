/* Unit tests that need no browser: parsing, every template's HTML, the
   answer-space directives, QR codes, Vietnamese dates and amounts, the
   Nghị định 30 letter and the Word templates. Chromium: test/pdf.browser.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { encode } from "uqr";
import {
  COMPANY,
  ND30,
  OFFICE_FILES,
  SpecError,
  TEMPLATES,
  amountInWords,
  buildOfficeTemplates,
  composeDocument,
  longDate,
  parseDocument,
  qrSvg,
  renderBody,
  shortDate,
  splitSections,
} from "../src/index.js";

const EXAMPLES = new URL("../examples/", import.meta.url);
const example = (name) => readFileSync(new URL(name, EXAMPLES), "utf8");

test("every template has a committed sample that composes", () => {
  const used = new Set();
  for (const f of readdirSync(EXAMPLES).filter((f) => f.endsWith(".md"))) {
    const { html, options, template } = composeDocument(example(f), { where: f });
    used.add(template);
    assert.ok(html.startsWith("<article class=\"th-doc"), f);
    assert.ok(options.title, `${f} has a title`);
    assert.equal(options.format, "a4");
    assert.ok(options.css.length > 1000);
  }
  assert.deepEqual([...used].sort(), Object.keys(TEMPLATES).sort());
});

test("front matter: parsed, checked, unknown fields fail", () => {
  const spec = parseDocument("---\ntemplate: worksheet\ntitle: Phân số\n---\n## Tính\n\n1 + 1\n");
  assert.equal(spec.template, "worksheet");
  assert.equal(spec.body, "## Tính\n\n1 + 1");
  assert.throws(() => parseDocument("# no front matter"), SpecError);
  assert.throws(() => composeDocument("---\ntemplate: poster\n---\n"), /template" must be one of/);
  assert.throws(() => composeDocument("---\ntemplate: worksheet\ntitle: x\ncolour: red\n---\n## a\n"), /no field "colour"/);
  assert.throws(() => composeDocument("---\ntemplate: worksheet\n---\n## a\n"), /needs "title"/);
  assert.throws(() => composeDocument("---\ntemplate: worksheet\ntitle: x\nstudent: Họ tên\n---\n## a\n"), /"student" must be an array/);
  assert.throws(() => composeDocument("---\ntemplate: worksheet\ntitle: x\n---\nno task\n"), /at least one task/);
});

test("worksheet: student line, numbered tasks, answer spaces, QR to the online version", () => {
  const { html, options } = composeDocument(example("phieu-hoc-tap.md"));
  assert.match(html, /<b>Họ và tên:<\/b><i><\/i>/);
  assert.match(html, /<span class="th-task-no">Bài 1\.<\/span>/);
  assert.match(html, /<span class="th-task-no">Bài 5\.<\/span>/);
  assert.match(html, /th-answer--lines" role="presentation">(<span><\/span>){3}<\/div>/);
  assert.match(html, /th-answer--grid" role="presentation" style="--lines: 4"/);
  assert.match(html, /<a class="th-qr" href="https:\/\/thichhoc.com\/toan-6\/phan-so">/);
  assert.match(html, /Làm bài trực tuyến/);
  assert.deepEqual(options.footer, { left: "thichhoc.com · Phân số và số thập phân", right: "Trang {page}/{pages}" });
});

test("body directives: placeholders survive Markdown, unknown ones fail, code is left alone", () => {
  const html = renderBody("Điền: {{blank 4}}\n\n{{box 2}}\n\n```\n{{lines 9}}\n```\n\n{{page-break}}");
  assert.match(html, /<span class="th-blank" style="--w: 4"><\/span>/);
  assert.match(html, /th-answer--box" role="presentation" style="--lines: 2"/);
  assert.match(html, /<code>\{\{lines 9\}\}/);
  assert.match(html, /th-page-break/);
  assert.throws(() => renderBody("{{answer}}"), /unknown directive/);
  assert.throws(() => renderBody("{{lines 99}}"), /use 1 to 30 lines/);
  // Raw HTML stays escaped.
  assert.match(renderBody("<script>x</script>"), /&lt;script&gt;/);
});

test("sections split at headings outside code fences", () => {
  const { intro, sections } = splitSections("Mở đầu\n## A\na\n```\n## not\n```\n## B\nb");
  assert.equal(intro, "Mở đầu");
  assert.deepEqual(sections.map((s) => s.heading), ["A", "B"]);
  assert.match(sections[0].body, /## not/);
});

test("qr: a valid code in ink, runs merged, the same text the same SVG", () => {
  const url = "https://thichhoc.com/toan-6/phan-so";
  const svg = qrSvg(url, { title: "Mã QR" });
  assert.equal(svg, qrSvg(url, { title: "Mã QR" }));
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 (\d+) \1" shape-rendering="crispEdges" role="img" aria-label="Mã QR">/);
  // Every dark module of the encoder is drawn: count module area in the path.
  const { data } = encode(url, { ecc: "M", border: 0 });
  const dark = data.flat().filter(Boolean).length;
  const drawn = [...svg.matchAll(/h(\d+)v1/g)].reduce((n, m) => n + Number(m[1]), 0);
  assert.equal(drawn, dark);
  assert.throws(() => qrSvg(""));
});

test("Vietnamese dates and amounts", () => {
  assert.equal(longDate("2026-01-05"), "ngày 05 tháng 01 năm 2026");
  assert.equal(longDate("2026-11-26"), "ngày 26 tháng 11 năm 2026");
  assert.equal(longDate("2026-06-09"), "ngày 09 tháng 6 năm 2026");
  assert.equal(shortDate("2026-03-07"), "07/03/2026");
  assert.throws(() => longDate("2026-02-30"), /calendar date/);
  assert.equal(amountInWords(0), "Không đồng");
  assert.equal(amountInWords(15), "Mười lăm đồng");
  assert.equal(amountInWords(21), "Hai mươi mốt đồng");
  assert.equal(amountInWords(105), "Một trăm lẻ năm đồng");
  assert.equal(amountInWords(1005000), "Một triệu không trăm lẻ năm nghìn đồng");
  assert.equal(amountInWords(10560000), "Mười triệu năm trăm sáu mươi nghìn đồng");
  assert.equal(amountInWords(2500000000), "Hai tỷ năm trăm triệu đồng");
});

test("quotation: totals, VAT and the amount in words", () => {
  const { html } = composeDocument(example("bao-gia.md"));
  assert.match(html, /Cộng tiền hàng, dịch vụ<\/td><td class="num">9\u202F600\u202F000/);
  assert.match(html, /Thuế GTGT \(10 %\)<\/td><td class="num">960\u202F000/);
  assert.match(html, /Tổng cộng<\/td><td class="num">10\u202F560\u202F000/);
  assert.match(html, /Mười triệu năm trăm sáu mươi nghìn đồng/);
  const req = composeDocument(example("de-nghi-thanh-toan.md")).html;
  assert.match(req, /Đề nghị thanh toán/);
  assert.match(req, /hóa đơn điện tử số <b>00000123<\/b>, ký hiệu <b>1C26TTH<\/b>/);
  assert.throws(
    () => composeDocument("---\ntemplate: quotation\nkind: payment-request\ncustomer: { name: A }\nitems: [{ name: x, price: 1 }]\n---\n"),
    /names the e-invoice/,
  );
});

test("official letter: the format of Nghị định 30/2020, no brand", () => {
  const { html, options } = composeDocument(example("cong-van.md"));
  assert.match(html, /CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/);
  assert.match(html, /Độc lập - Tự do - Hạnh phúc/);
  assert.match(html, /Số: 15\/THICHHOC-KD/);
  assert.match(html, /Đà Nẵng, ngày 26 tháng 11 năm 2026/);
  assert.match(html, /V\/v đề nghị phối hợp/);
  assert.match(html, /<p>- Như trên;<\/p><p>- Phòng Giáo dục Trung học \(để biết\);<\/p><p>- Lưu: VT, KD\.<\/p>/);
  assert.doesNotMatch(html, /<svg/, "no lockup, no QR");
  assert.deepEqual(options.margin, [20, 15, 20, 30]);
  assert.deepEqual(options.header, { center: "{page}" });
  assert.equal(options.firstPage.header, null);
  assert.match(options.firstPage.footer.left, /Website: thichhoc.com/);
  assert.equal(options.fonts.length, 4);
  assert.match(options.css, /font-family: "Tinos"/);
  assert.match(options.css, /font-size: 14pt/);
  assert.equal(ND30.body, 14);
  assert.throws(() => composeDocument(example("cong-van.md").replace("15/THICHHOC-KD", "5/THICHHOC-KD")), /leading zero/);
  assert.throws(() => composeDocument(example("cong-van.md").replace("15/THICHHOC-KD", "15/thichhoc kd")), /KÝ HIỆU/);
});

test("company facts come from one place and can be overridden", () => {
  assert.equal(COMPANY.name, "CÔNG TY TNHH THICHHOC");
  assert.equal(COMPANY.taxId, "0402343529");
  const { html } = composeDocument({ template: "letterhead", company: { phone: "0900000000" }, body: "Xin chào." });
  assert.match(html, /ĐT: 0900 000 000/);
  assert.match(html, /Mã số thuế: 0402343529/);
});

test("certificate: landscape named page, QR and signers", () => {
  const { html, options } = composeDocument(example("giay-chung-nhan.md"));
  assert.match(options.css, /@page th-certificate \{\n  size: var\(--page-a4-height\) var\(--page-a4-width\);/);
  assert.match(html, /Nguyễn Minh Khang/);
  assert.match(html, /Xác minh giấy chứng nhận/);
  assert.match(html, new RegExp(COMPANY.representative.name));
  assert.equal(options.footer, null);
});

test("brand stylesheet reads tokens only: no raw colours or pixel sizes", () => {
  const css = readFileSync(new URL("../src/styles/documents.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(css, /\d(px|mm|cm|pt)\b/);
});

test("Word templates: every file, the token styles, the same bytes twice", async () => {
  const a = await buildOfficeTemplates();
  const b = await buildOfficeTemplates();
  assert.deepEqual(Object.keys(a), [...OFFICE_FILES]);
  for (const f of OFFICE_FILES) assert.equal(Buffer.compare(Buffer.from(a[f]), Buffer.from(b[f])), 0, f);
  const styles = strFromU8(unzipSync(a["thichhoc.docx"])["word/styles.xml"]);
  assert.match(styles, /w:styleId="Heading1"/);
  assert.match(styles, /w:styleId="Heading3"/);
  assert.match(styles, /w:styleId="Caption"/);
  assert.match(styles, /w:styleId="thichhocTable"/);
  assert.match(styles, /Be Vietnam Pro/);
  assert.match(styles, /Bricolage Grotesque/);
  assert.match(styles, /w:val="14302E"/, "ink from the tokens");
  const letter = strFromU8(unzipSync(a["cong-van.docx"])["word/document.xml"]);
  assert.match(letter, /Times New Roman/);
  assert.match(letter, /CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/);
  const core = strFromU8(unzipSync(a["cong-van.docx"])["docProps/core.xml"]);
  assert.match(core, /2026-01-01T00:00:00Z/);
});
