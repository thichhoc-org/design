/* ============================================================
   office.js — Word templates for staff who write in Word or Google
   Docs, generated from the design tokens (never hand-picked):

     thichhoc.docx     the brand styles (Title, Heading 1–3, Normal,
                       Caption, Quote, the "thichhoc Table") with a
                       page that shows each one
     giay-tieu-de.docx letterhead: lockup + company in the first
                       page's header, the company line and Trang x/y
                       in the footer
     cong-van.docx     công văn in the format of Nghị định 30/2020
                       (Times New Roman, the decree's margins, sizes
                       and layout; no brand)

   Built with `docx` (MIT). The output is byte-for-byte reproducible:
   docx's random ids are drawn from a seeded generator, the core
   properties' dates and the zip entries' times are fixed, so
   `pnpm check` can rebuild the files and compare bytes.
   ============================================================ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { tokens } from "@thichhoc-org/tokens";
import { lockupBox } from "@thichhoc-org/brand";
import { COMPANY, formatPhone } from "./company.js";
import { ND30 } from "./templates/official-letter.js";

/** The files buildOfficeTemplates() writes, in office/. */
export const OFFICE_FILES = ["thichhoc.docx", "giay-tieu-de.docx", "cong-van.docx"];

/** Fixed timestamp of every generated file (core properties, zip entries). */
const EPOCH = "2026-01-01T00:00:00Z";

const C = tokens.color.light;
const hex = (c) => c.replace("#", "").toUpperCase();
const PT = tokens.printText;
const face = (role) => tokens.font[role].family;
/** Word sizes are half-points. */
const half = (pt) => Math.round(pt * 2);
/** Spacing and line heights are twentieths of a point. */
const twip = (pt) => Math.round(pt * 20);
const mmToTwip = (mm) => Math.round((mm / 25.4) * 1440);
/** Border widths are eighths of a point. */
const eighth = (pt) => Math.max(2, Math.round(pt * 8));
const RULE = tokens.print.rule.value;

/* The text width of an A4 page with the token margins, for right tab stops. */
const A4_TEXT = mmToTwip(tokens.page.a4.width - tokens.page.a4.margin[1] - tokens.page.a4.margin[3]);

/* Word's "at least": the token leading, and room to grow for an inline equation. */
const leading = (step) => ({ line: twip(PT[step].size * PT[step].lineHeight), lineRule: "atLeast" });

/* Mulberry32: the seeded generator docx's ids are drawn from while building. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- styles from tokens ---------- */

function brandStyles(d) {
  const heading = (step, extra = {}) => ({
    run: { font: face("display"), size: half(PT[step].size), bold: PT[step].weight >= 600, color: hex(C.ink) },
    paragraph: {
      spacing: { before: twip(PT[step].size * 1.2), after: twip(PT[step].size * 0.4), ...leading(step) },
      keepNext: true,
      keepLines: true,
      ...extra,
    },
  });
  return {
    default: {
      document: {
        run: { font: face("body"), size: half(PT.body.size), color: hex(C.ink) },
        paragraph: { spacing: { after: twip(PT.body.size * 0.6), ...leading("body") } },
      },
      title: {
        run: { font: face("display"), size: half(PT.display.size), bold: true, color: hex(C.ink) },
        paragraph: { spacing: { after: twip(PT.display.size * 0.3), ...leading("display") } },
      },
      heading1: heading("h1", { border: { bottom: { style: "single", size: eighth(RULE * 3), color: hex(C.accent), space: 4 } } }),
      heading2: heading("h2"),
      heading3: heading("h3"),
      caption: {
        run: { font: face("body"), size: half(PT.footnote.size), color: hex(C.ink), italics: false },
        paragraph: { spacing: { before: twip(3), after: twip(4), ...leading("footnote") } },
      },
      listParagraph: { paragraph: { spacing: { after: twip(2) } } },
      hyperlink: { run: { color: hex(C.accent), underline: { type: "single", color: hex(C.accent) } } },
    },
    paragraphStyles: [
      {
        id: "Quote",
        name: "Quote",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        paragraph: {
          indent: { left: twip(PT.body.size * 1.2) },
          border: { left: { style: "single", size: eighth(RULE * 4), color: hex(C.accent), space: 8 } },
        },
      },
      {
        id: "Subtitle",
        name: "Subtitle",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { font: face("display"), size: half(PT.h3.size), color: hex(C.ink) },
      },
      {
        id: "Eyebrow",
        name: "Eyebrow",
        basedOn: "Normal",
        next: "Title",
        quickFormat: true,
        run: { font: face("display"), size: half(PT.label.size), bold: true, allCaps: true, characterSpacing: twip(PT.label.size * 0.08) },
        paragraph: { spacing: { after: twip(2) } },
      },
      {
        id: "Small",
        name: "Small",
        basedOn: "Normal",
        quickFormat: true,
        run: { size: half(PT.small.size) },
        paragraph: { spacing: { after: 0, ...leading("small") } },
      },
    ],
  };
}

/* The "thichhoc Table" style. docx cannot declare a table style next to its
   defaults, so normalise() adds it to word/styles.xml. */
function tableStyleXml() {
  const border = (side, pt, color) => `<w:${side} w:val="single" w:sz="${eighth(pt)}" w:space="0" w:color="${hex(color)}"/>`;
  return (
    `<w:style w:type="table" w:styleId="thichhocTable">` +
    `<w:name w:val="thichhoc Table"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="40"/><w:qFormat/>` +
    `<w:pPr><w:spacing w:before="0" w:after="0" w:line="${twip(PT.small.size * PT.small.lineHeight)}" w:lineRule="atLeast"/></w:pPr>` +
    `<w:rPr><w:sz w:val="${half(PT.small.size)}"/><w:szCs w:val="${half(PT.small.size)}"/></w:rPr>` +
    `<w:tblPr><w:tblBorders>` +
    ["top", "left", "bottom", "right", "insideH", "insideV"].map((side) => border(side, RULE, C["rule-strong"])).join("") +
    `</w:tblBorders><w:tblCellMar><w:top w:w="57" w:type="dxa"/><w:left w:w="113" w:type="dxa"/><w:bottom w:w="57" w:type="dxa"/><w:right w:w="113" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
    `<w:tblStylePr w:type="firstRow"><w:rPr><w:b/><w:sz w:val="${half(PT.label.size)}"/><w:szCs w:val="${half(PT.label.size)}"/></w:rPr>` +
    `<w:tcPr><w:tcBorders>${border("bottom", RULE * 2, C.ink)}</w:tcBorders></w:tcPr></w:tblStylePr>` +
    `</w:style>`
  );
}

/* A4 with the token margins. */
function a4Page(d, margin = tokens.page.a4.margin) {
  const [top, outside, bottom, inside] = margin;
  return {
    size: { width: mmToTwip(tokens.page.a4.width), height: mmToTwip(tokens.page.a4.height), orientation: d.PageOrientation.PORTRAIT },
    margin: { top: mmToTwip(top), right: mmToTwip(outside), bottom: mmToTwip(bottom), left: mmToTwip(inside), header: mmToTwip(top / 2), footer: mmToTwip(bottom / 2) },
  };
}

function lockupImage(d) {
  const file = fileURLToPath(import.meta.resolve("@thichhoc-org/brand/assets/png/lockup-light.png"));
  const box = lockupBox();
  const h = (tokens.print.lockup.value / 25.4) * 96; // px at 96 dpi, docx's unit
  return new d.ImageRun({
    type: "png",
    data: readFileSync(file),
    transformation: { width: Math.round((h * box.width) / box.height), height: Math.round(h) },
    altText: { name: "thichhoc.com", title: "thichhoc.com", description: "Logo thichhoc.com" },
  });
}

const pageFooter = (d, left) =>
  new d.Footer({
    children: [
      new d.Paragraph({
        style: "Small",
        tabStops: [{ type: d.TabStopType.RIGHT, position: A4_TEXT }],
        children: [new d.TextRun(left), new d.TextRun({ children: ["\tTrang ", d.PageNumber.CURRENT, "/", d.PageNumber.TOTAL_PAGES] })],
      }),
    ],
  });

/* ---------- thichhoc.docx ---------- */

function styleGuide(d) {
  const P = (text, opts = {}) => new d.Paragraph({ ...opts, children: [new d.TextRun(text)] });
  const row = (cells, header = false) => new d.TableRow({ tableHeader: header, children: cells.map((t) => new d.TableCell({ children: [new d.Paragraph(t)] })) });
  return new d.Document({
    creator: "thichhoc.com",
    title: "Mẫu văn bản thichhoc",
    description: "Kiểu chữ thichhoc cho Word và Google Docs, sinh từ design tokens.",
    styles: brandStyles(d),
    sections: [
      {
        properties: { page: a4Page(d) },
        headers: { default: new d.Header({ children: [new d.Paragraph({ children: [lockupImage(d)] })] }) },
        footers: { default: pageFooter(d, "thichhoc.com") },
        children: [
          P("Tài liệu", { style: "Eyebrow" }),
          P("Tiêu đề văn bản", { heading: d.HeadingLevel.TITLE }),
          P("Phụ đề hoặc một dòng mô tả ngắn (Subtitle)", { style: "Subtitle" }),
          P("1. Đề mục cấp 1 (Heading 1)", { heading: d.HeadingLevel.HEADING_1 }),
          P(
            "Đây là đoạn văn bản thường (Normal): Be Vietnam Pro 10,5 pt, màu mực. Chọn kiểu trong thanh Styles thay vì tự chỉnh phông, cỡ chữ và màu: mọi văn bản của công ty sẽ giống nhau, và sửa một kiểu là sửa cả văn bản.",
          ),
          P("1.1. Đề mục cấp 2 (Heading 2)", { heading: d.HeadingLevel.HEADING_2 }),
          P("Danh sách dùng kiểu List Paragraph:"),
          new d.Paragraph({ text: "Mục thứ nhất;", bullet: { level: 0 } }),
          new d.Paragraph({ text: "Mục thứ hai.", bullet: { level: 0 } }),
          P("Đề mục cấp 3 (Heading 3)", { heading: d.HeadingLevel.HEADING_3 }),
          P("Trích dẫn hoặc ghi chú quan trọng dùng kiểu Quote: viền trái màu teal, không tô nền, in đen trắng vẫn rõ.", { style: "Quote" }),
          P("Bảng 1. Bảng dùng kiểu “thichhoc Table”; dòng chú thích này dùng kiểu Caption.", { style: "Caption" }),
          new d.Table({
            style: "thichhocTable",
            width: { size: 100, type: d.WidthType.PERCENTAGE },
            rows: [row(["Hạng mục", "Số lượng", "Ghi chú"], true), row(["Phiếu học tập", "24", "Bản PDF và bản trực tuyến"]), row(["Tập huấn", "1", "2 giờ"])],
          }),
          P(""),
          P("Ghi chú nhỏ, nguồn số liệu: kiểu Small, 9,5 pt — cỡ nhỏ nhất được in.", { style: "Small" }),
        ],
      },
    ],
  });
}

/* ---------- giay-tieu-de.docx ---------- */

function letterheadDoc(d) {
  const c = COMPANY;
  const right = (text, opts = {}) => new d.Paragraph({ style: "Small", alignment: d.AlignmentType.RIGHT, children: [new d.TextRun({ text, ...opts })] });
  const none = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const band = new d.Table({
    width: { size: 100, type: d.WidthType.PERCENTAGE },
    borders: {
      top: none,
      left: none,
      right: none,
      insideHorizontal: none,
      insideVertical: none,
      bottom: { style: d.BorderStyle.SINGLE, size: eighth(RULE * 3), color: hex(C.accent) },
    },
    rows: [
      new d.TableRow({
        children: [
          new d.TableCell({ width: { size: 35, type: d.WidthType.PERCENTAGE }, children: [new d.Paragraph({ children: [lockupImage(d)] })] }),
          new d.TableCell({
            width: { size: 65, type: d.WidthType.PERCENTAGE },
            children: [
              right(c.name, { bold: true }),
              right(c.address),
              right(`Mã số thuế: ${c.taxId}`),
              right(`ĐT: ${formatPhone(c.phone)} · Email: ${c.email} · Web: ${c.website}`),
              new d.Paragraph({ style: "Small", children: [] }),
            ],
          }),
        ],
      }),
    ],
  });
  const P = (text, opts = {}) => new d.Paragraph({ ...opts, children: [new d.TextRun(text)] });
  const footer = `${c.name} · MST ${c.taxId} · ${c.website}`;
  return new d.Document({
    creator: "thichhoc.com",
    title: "Giấy tiêu đề thichhoc",
    styles: brandStyles(d),
    sections: [
      {
        properties: { page: a4Page(d), titlePage: true },
        headers: {
          first: new d.Header({ children: [band] }),
          default: new d.Header({ children: [new d.Paragraph({ children: [lockupImage(d)] })] }),
        },
        footers: { first: pageFooter(d, footer), default: pageFooter(d, footer) },
        children: [
          new d.Paragraph({
            tabStops: [{ type: d.TabStopType.RIGHT, position: A4_TEXT }],
            children: [new d.TextRun("Số: …/2026/THICHHOC"), new d.TextRun({ text: `\t${c.city}, ngày … tháng … năm 2026`, italics: true })],
          }),
          new d.Paragraph({ children: [new d.TextRun({ text: "Kính gửi: ", bold: true }), new d.TextRun("[Tên người nhận, đơn vị]")] }),
          P("[Địa chỉ người nhận]"),
          new d.Paragraph({ children: [new d.TextRun({ text: "V/v: ", bold: true }), new d.TextRun("[nội dung chính của thư]")] }),
          P("Kính thưa [Quý Ông/Bà],"),
          new d.Paragraph({ alignment: d.AlignmentType.JUSTIFIED, children: [new d.TextRun("[Nội dung thư. Gõ vào đây, giữ kiểu Normal.]")] }),
          P("Trân trọng."),
          new d.Paragraph({ alignment: d.AlignmentType.CENTER, indent: { left: mmToTwip(95) }, children: [new d.TextRun({ text: c.representative.title.toLocaleUpperCase("vi"), bold: true })] }),
          P(""),
          P(""),
          P(""),
          new d.Paragraph({ alignment: d.AlignmentType.CENTER, indent: { left: mmToTwip(95) }, children: [new d.TextRun({ text: c.representative.name, bold: true })] }),
        ],
      },
    ],
  });
}

/* ---------- cong-van.docx (Nghị định 30/2020) ---------- */

function officialLetterDoc(d) {
  const c = COMPANY;
  const n = ND30;
  const TNR = "Times New Roman";
  const run = (text, size, opts = {}) => new d.TextRun({ text, font: TNR, size: half(size), color: "000000", ...opts });
  const para = (children, opts = {}) => new d.Paragraph({ spacing: { before: 0, after: 0, line: 240, lineRule: "auto" }, ...opts, children });
  const centre = (children, opts = {}) => para(children, { alignment: d.AlignmentType.CENTER, ...opts });
  const none = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
  const cell = (children, width) => new d.TableCell({ width: { size: width, type: d.WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children });
  const blackRule = { style: d.BorderStyle.SINGLE, size: eighth(0.5), color: "000000", space: 1 };
  const [top, right, bottom, left] = n.margin;
  const content = mmToTwip(210 - right - left);
  const w1 = Math.round(content * 0.38);
  const w2 = content - w1;
  const gap = twip(n.paragraphGap);

  // Ô 1–5b: the same 38/62 split as the PDF template, three rows so "Số" and the date share a line.
  const head = new d.Table({
    width: { size: content, type: d.WidthType.DXA },
    columnWidths: [w1, w2],
    borders: noBorders,
    rows: [
      new d.TableRow({
        children: [
          cell(
            [
              centre([run(c.name, n.org, { bold: true })]),
              // II.2: a rule under the issuing body, 1/3–1/2 of the line.
              centre([], { border: { bottom: blackRule }, indent: { left: Math.round(w1 * 0.32), right: Math.round(w1 * 0.32) } }),
            ],
            w1,
          ),
          cell(
            [
              centre([run("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", n.nation, { bold: true })]),
              centre([run("Độc lập - Tự do - Hạnh phúc", n.motto, { bold: true })]),
              // II.1: a rule as long as the motto.
              centre([], { border: { bottom: blackRule }, indent: { left: Math.round(w2 * 0.2), right: Math.round(w2 * 0.2) } }),
            ],
            w2,
          ),
        ],
      }),
      new d.TableRow({
        children: [
          cell([centre([run("Số: …/THICHHOC-…", n.number)], { spacing: { before: gap } })], w1),
          cell([centre([run(`${c.city}, ngày … tháng … năm 20…`, n.date, { italics: true })], { spacing: { before: gap } })], w2),
        ],
      }),
      new d.TableRow({ children: [cell([centre([run("V/v [trích yếu nội dung]", n.about)], { spacing: { before: gap } })], w1), cell([para([])], w2)] }),
    ],
  });
  const body = (text) =>
    para([run(text, n.body)], {
      alignment: d.AlignmentType.JUSTIFIED,
      indent: { firstLine: mmToTwip(n.indent) },
      spacing: { before: 0, after: gap, line: Math.round(240 * n.leading), lineRule: "auto" },
    });
  const foot = new d.Table({
    width: { size: content, type: d.WidthType.DXA },
    columnWidths: [Math.round(content / 2), content - Math.round(content / 2)],
    borders: noBorders,
    rows: [
      new d.TableRow({
        children: [
          cell(
            [
              para([run("Nơi nhận:", n.recipientsLabel, { bold: true, italics: true })]),
              para([run("- Như trên;", n.recipients)]),
              para([run("- …;", n.recipients)]),
              para([run("- Lưu: VT, ….", n.recipients)]),
            ],
            Math.round(content / 2),
          ),
          cell(
            [
              centre([run(c.representative.title.toLocaleUpperCase("vi"), n.signer, { bold: true })]),
              centre([], { spacing: { before: 0, after: 0, line: mmToTwip(n.signatureSpace), lineRule: "exact" } }),
              centre([run(c.representative.name, n.signer, { bold: true })]),
            ],
            content - Math.round(content / 2),
          ),
        ],
      }),
    ],
  });
  const contact = [`Địa chỉ: ${c.address.replace(/,\s*Việt Nam$/, "")}`, `ĐT: ${formatPhone(c.phone)} · Email: ${c.email} · Website: ${c.website}`];
  return new d.Document({
    creator: c.name,
    title: "Mẫu công văn (Nghị định 30/2020/NĐ-CP)",
    styles: { default: { document: { run: { font: TNR, size: half(n.body), color: "000000" } } } },
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            size: { width: mmToTwip(210), height: mmToTwip(297) },
            margin: { top: mmToTwip(top), right: mmToTwip(right), bottom: mmToTwip(bottom), left: mmToTwip(left), header: mmToTwip(top / 2), footer: mmToTwip(bottom / 4) },
          },
        },
        // I.7: the page number centred in the top margin, not on page 1.
        headers: {
          first: new d.Header({ children: [para([])] }),
          default: new d.Header({ children: [centre([new d.TextRun({ children: [d.PageNumber.CURRENT], font: TNR, size: half(n.folio) })])] }),
        },
        // III.4: ô 13 under a full-width rule, on page 1.
        footers: {
          first: new d.Footer({
            children: contact.map((t, i) => para([run(t, n.contact)], i === 0 ? { border: { top: { ...blackRule, space: 2 } } } : {})),
          }),
          default: new d.Footer({ children: [para([])] }),
        },
        children: [
          head,
          centre([run("Kính gửi: [tên cơ quan, tổ chức nhận văn bản]", n.body)], { spacing: { before: gap * 3, after: gap * 2 } }),
          body("[Nội dung công văn: Times New Roman 14, căn đều hai lề, lùi đầu dòng 1,27 cm, cách đoạn 6 pt, giãn dòng 1,3.]"),
          body("[Đoạn tiếp theo.]"),
          body("Trân trọng./."),
          para([]),
          foot,
        ],
      },
    ],
  });
}

/* ---------- build ---------- */

/* Zip again with fixed entry times and fixed core-property dates, same entry order. */
function normalise(buf, { tableStyle = false } = {}) {
  const files = unzipSync(new Uint8Array(buf));
  // A zip stores DOS times in LOCAL wall-clock fields, so a Date built from a
  // UTC instant zips differently in every time zone. Build it from local
  // fields instead: the bytes are then the same on a Mac in Asia/Ho_Chi_Minh
  // and on the Linux CI runner in UTC.
  const mtime = new Date(2026, 0, 1, 0, 0, 0);
  const out = {};
  // docx numbers drawings with a counter that lives as long as the module:
  // renumber them per document, in entry order, so a build never depends on
  // what was built before it in the same process.
  let drawing = 0;
  for (const [name, data] of Object.entries(files)) {
    let bytes = data;
    if (/^word\/.*\.xml$/.test(name)) {
      const xml = strFromU8(data);
      if (xml.includes("<wp:docPr ")) bytes = strToU8(xml.replace(/<wp:docPr id="\d+"/g, () => `<wp:docPr id="${++drawing}"`));
    }
    if (name === "word/styles.xml" && tableStyle) bytes = strToU8(strFromU8(data).replace("</w:styles>", `${tableStyleXml()}</w:styles>`));
    if (name === "docProps/core.xml") {
      bytes = strToU8(
        strFromU8(data)
          .replace(/(<dcterms:created[^>]*>)[^<]*/, `$1${EPOCH}`)
          .replace(/(<dcterms:modified[^>]*>)[^<]*/, `$1${EPOCH}`),
      );
    }
    out[name] = [bytes, { mtime, level: 9 }];
  }
  return zipSync(out, { mtime });
}

/** Build every Word template: { "thichhoc.docx": Uint8Array, … } — the same bytes on every run. */
export async function buildOfficeTemplates() {
  const d = await import("docx");
  const builders = { "thichhoc.docx": styleGuide, "giay-tieu-de.docx": letterheadDoc, "cong-van.docx": officialLetterDoc };
  const out = {};
  const random = Math.random;
  try {
    for (const [name, build] of Object.entries(builders)) {
      Math.random = seeded(name.length * 7919);
      out[name] = normalise(await d.Packer.toBuffer(build(d)), { tableStyle: name !== "cong-van.docx" });
    }
  } finally {
    Math.random = random;
  }
  return out;
}
