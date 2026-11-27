# Documents — the design guide

The everyday paper of thichhoc: what a teacher hands out in class and what the
company sends out. Every document is a Markdown file with YAML front matter;
`@thichhoc-org/documents` turns it into an A4 PDF on the print foundation
([print.md](../print.md)), and generates the Word templates for staff who write
in Word or Google Docs.

| Template | Vietnamese name | For | Sample |
|---|---|---|---|
| `worksheet` | Phiếu học tập | a class exercise: name + class line, numbered tasks, answer space, QR to the online version | `examples/phieu-hoc-tap.md` |
| `handout` | Tóm tắt lý thuyết | a lesson summary: definitions in boxes, formulas, tables | `examples/tom-tat-ly-thuyet.md` |
| `formula-sheet` | Bảng công thức | a dense reference on one page, two (or three) columns | `examples/bang-cong-thuc.md` |
| `letterhead` | Thư trên giấy tiêu đề | a letter to a school, a partner, a customer | `examples/thu-giay-tieu-de.md` |
| `official-letter` | Công văn | a letter to a state body, in the format of Nghị định 30/2020 | `examples/cong-van.md` |
| `quotation` | Báo giá / Đề nghị thanh toán | a priced offer, or the cover sent with an e-invoice | `examples/bao-gia.md`, `examples/de-nghi-thanh-toan.md` |
| `report` | Báo cáo | a cover page, then numbered sections | `examples/bao-cao.md` |
| `certificate` | Giấy chứng nhận | a course certificate, A4 landscape, with a verification QR | `examples/giay-chung-nhan.md` |

Each sample is committed with its PDF and a PNG per page beside it
(`packages/documents/examples/`).

## 1. Principles

- **One look, two families.** Learning materials and company documents share
  the lockup, the faces, the pt type scale and the rules; they differ only in
  what the header carries (lesson facts vs. company facts).
- **Photocopier first.** Most of this paper is printed on an office laser and
  copied in black and white. Text is `ink` only; the `accent` appears only on
  rules and marks (header rule, section bars, box edges) and prints as a mid
  grey; nothing is filled behind text — boxes are outlines in `rule-strong`.
  Every sample is checked in grey as well as in colour.
- **The format wins where there is one.** A công văn to a state body follows
  Nghị định 30/2020 exactly; the brand steps back to where the format leaves
  room. Everywhere else the brand style applies.
- **Facts come from one place.** Company name, tax code, address, phone, email
  and website are `COMPANY` in `packages/brand/src/company.js` (shared with
  the email footer), copied from the registration certificate via the
  thichhoc.com legal page. A document never
  retypes them; `company:` in the front matter overrides a field when needed.
- **Nothing smaller than 9.5 pt**, never hyphenated, Vietnamese number and date
  notation (`2,5`, `10 000`, `ngày 05 tháng 01 năm 2026`).

## 2. Anatomy

### Learning materials (A4, 18 · 15 · 18 · 15 mm)

```
┌──────────────────────────────────────────────────────────────┐
│ [daisy] thichhoc.com │ Tài liệu học tập                 ▓▓▓▓ │  lockup + issuer · QR (20 mm)
│ PHIẾU HỌC TẬP                                           ▓▓▓▓ │  kind (label, caps, tracked)
│ Phân số và số thập phân                       Làm bài trực   │  title (h1, 20 pt)
│ Toán · Lớp 6 · Chương 5 · Thời gian: 25 phút  tuyến + URL    │  meta (9.5 pt)
│━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│  accent rule, 1.5 pt
│ Họ và tên: ……………………………………   Lớp: ………   Ngày: ………           │  student line (worksheet)
│ ┌ Hướng dẫn. … ──────────────────────────────────────────┐   │  instructions (outline)
│ Bài 1. Task heading                                          │  numbered task, kept whole
│   text, $math$, figure                                       │
│   ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄    │  answer lines / box / grid
│ thichhoc.com · <title>                          Trang 1/2    │  footer
└──────────────────────────────────────────────────────────────┘
```

- **QR to the online version** (`url:`): 20 mm (`print.qr`), with a caption and
  the URL spelled out under it for whoever has no phone at hand; in the PDF the
  block is also a link. The code is drawn in code (`qrSvg`, encoder `uqr`, MIT):
  one path in `ink`, error correction M (survives a photocopy or a pen stroke).
- **Answer space** is written in the body, on a line of its own:

  | Directive | Draws |
  |---|---|
  | `{{lines 4}}` | 4 dotted lines, `print.answer-line` (8 mm, the school-notebook pitch) apart |
  | `{{box 5}}` | an outlined box 5 lines high |
  | `{{grid 6}}` | a 5 mm squared grid (`print.answer-grid`, giấy kẻ ô vuông), 6 lines high |
  | `{{blank}}`, `{{blank 10}}` | inline: a dotted blank to fill in (6 em, or 10 em) — outside `$…$` |
  | `{{page-break}}` | a new page |

- **Tasks** are the `## ` headings of a worksheet: each becomes "Bài n." (the
  label is `taskLabel:`, e.g. `Câu`) in the display face and is kept on one page
  with its answer space when it fits.
- **Handout**: sections under a short accent bar; a blockquote is a box
  (outline + accent edge) for a definition, a theorem, a note — start it with
  `**Định nghĩa.**`, `**Chú ý.**`. Running head from page 2.
- **Formula sheet**: compact one-line header, body in 2 (or 3, `columns:`)
  columns at 9.5 pt with a hairline between them; every `## ` section is kept
  whole in its column.

### Company documents

| | Letter (`letterhead`) | Quotation | Report | Certificate |
|---|---|---|---|---|
| Page | A4 portrait | A4 portrait | A4, cover full-bleed | A4 landscape |
| Brand | lockup + company block, accent rule | same | lockup, title bar, daisy motif cropped by the corner | lockup, double accent frame, two motifs in the corners |
| Running | footer: company · MST · website, Trang x/y | same | head: thichhoc.com · title; Trang x/y | none |

- **Letter**: Số / place and date on one line, Kính gửi, V/v, body justified,
  closing, signature block (role, room for signature and seal, name), attached
  documents.
- **Quotation / payment request**: two party blocks (Bên cung cấp, Khách
  hàng), an items table computed from `items:` (amounts with `formatNumber`,
  tabular figures), VAT as a rate, `exempt` or `included`, total and
  **Bằng chữ** (`amountInWords`). `kind: payment-request` is the cover sent with
  an e-invoice: it names the invoice (number, series, date) and the bank
  account. It is **not an invoice** — a VAT invoice in Vietnam is only the
  e-invoice issued through the tax authority's system (Nghị định 123/2020).
- **Report**: a cover (lockup, kind, title at 28 pt, subtitle, facts at the
  foot, distribution mark such as "Lưu hành nội bộ" boxed top-right), then the
  body with sections numbered `1.`, `1.1.` and a running head.
- **Certificate**: name in the display face over an accent hairline, reason in
  Markdown, place and date, one or two signers, the number and a QR to the
  verification page bottom-left.

## 3. The official letter (Nghị định 30/2020/NĐ-CP)

A company is not a state body, but the decree asks other organisations to
apply it "cho phù hợp", and a state body expects a letter in its format. The
`official-letter` template follows Phụ lục I to the letter:

| Element (ô) | Rule applied |
|---|---|
| Page | A4 portrait; margins top 20, bottom 20, left 30, right 15 mm (I.3: the smallest of each range) |
| Typeface | Times New Roman metrics, black (I.4) — see below |
| 1 Quốc hiệu, Tiêu ngữ | caps 12 pt bold / 13 pt bold, centred, motto underlined by a rule as long as the line |
| 2 Tên cơ quan | caps 12 pt bold, the parent body (if any) above in regular, a short centred rule under it |
| 3 Số, ký hiệu | `Số: 15/THICHHOC-KD`, 13 pt; a number below 10 takes a leading zero (checked) |
| 4 Địa danh, ngày | italic 13 pt, on the line of ô 3, centred under the motto; `ngày 05 tháng 01` (zero-padded day, months 1–2) |
| 5b Trích yếu | `V/v …` 12 pt under the number, 6 pt below it |
| 9a Kính gửi | 14 pt; several recipients as a list under the colon, `-` … `;` … `.` |
| 6 Nội dung | 14 pt, justified, first line indented 12.7 mm, 6 pt between paragraphs, 1.3 leading |
| 7 Chức vụ, họ tên | caps bold / bold 14 pt, centred on the right half, 30 mm for the signature and seal |
| 9b Nơi nhận | `Nơi nhận:` 12 pt bold italic, list 11 pt, last line `- Lưu: VT, KD.`, level with the signer's title |
| 12 | drafter's initials and copies (`drafter: KD(02)`), 11 pt |
| 13 | address, phone, email, **website** at the foot of page 1 under a full-width rule, 11 pt |
| Page numbers | centred in the top margin, 13 pt, none on page 1 (I.7) |

**The brand appears only in ô 13** (the website, which the format itself
provides for). No lockup, no brand face, no accent: the decree has no slot for
a logo.

**Typeface.** Times New Roman is Monotype's and cannot be committed. The PDF
uses **Tinos** (SIL OFL 1.1, from Google Fonts, committed in
`packages/documents/fonts/` with its licence and checksums), designed to be
metric-compatible: every glyph has Times New Roman's advance width, so lines
break as they would in Word. `@thichhoc-org/print`'s `fonts` option serves it and
admits it to the font-fallback check. The Word template `cong-van.docx` names
Times New Roman itself.

The values live in one table, `ND30` in `templates/official-letter.js`, each
with the clause it comes from. They are the decree's, not design tokens:
changing one breaks the format.

## 4. Writing a document

```markdown
---
template: worksheet
title: Phân số và số thập phân
subject: Toán
grade: Lớp 6
duration: 25 phút
url: https://thichhoc.com/toan-6/phan-so
instructions: Làm bài trực tiếp vào phiếu.
---

## Viết các phân số sau dưới dạng số thập phân

a) $\dfrac{3}{4} =$ {{blank 8}}

## So sánh hai phân số $\dfrac{5}{6}$ và $\dfrac{7}{9}$.

{{lines 3}}
```

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium     # once per machine
pnpm --filter @thichhoc-org/documents render phieu.md                  # → phieu.pdf
pnpm --filter @thichhoc-org/documents render *.md -o out/ --png        # several, + PNG per page (poppler)
pnpm --filter @thichhoc-org/documents render -- --templates            # every template and its fields
```

An unknown or mistyped field, a missing required field, an unknown directive or
a formula that does not parse fails with the file and field named — nothing is
silently dropped from the page. Fields per template: `--templates`, or
`TEMPLATES[name].fields`.

```js
import { renderDocument, composeDocument, openDocumentPrinter } from "@thichhoc-org/documents";

const { pdf, pages } = await renderDocument(text, { where: "phieu.md", baseDir: dir });
// no browser: the HTML and the @thichhoc-org/print options
const { html, options } = composeDocument(text);
```

Known limits (from the print foundation): `\ne`/`\neq` and Vietnamese inside
`\text{…}` fall back to a system font in KaTeX's hidden MathML, so the print
fails — write "khác" outside the formula.

## 5. Word and Google Docs

`packages/documents/office/` holds three .docx files generated from the tokens
(`pnpm --filter @thichhoc-org/documents office`; `pnpm check` rebuilds them and
compares bytes):

| File | What it is |
|---|---|
| `thichhoc.docx` | the brand styles, with a page that shows each: Title, Subtitle, Eyebrow, Heading 1–3 (Bricolage Grotesque, h1/h2/h3 of the pt scale, ink, Heading 1 with the accent rule), Normal (Be Vietnam Pro 10.5 pt, ink), Caption, Quote (accent edge), Small (9.5 pt), List Paragraph, Hyperlink (accent), and the **thichhoc Table** style (rule-strong hairlines, bold header row over an ink rule) |
| `giay-tieu-de.docx` | letterhead: lockup and company block in the first page's header, the lockup alone on later pages, company · MST · website and Trang x/y in the footer, a letter skeleton |
| `cong-van.docx` | công văn skeleton in the format above, Times New Roman, the decree's margins and sizes, page numbers from page 2, ô 13 in the first page's footer |

**Fonts.** Install Be Vietnam Pro and Bricolage Grotesque once (from
`packages/brand/fonts/`, or Google Fonts). Without them Word substitutes
another face; the styles still apply.

**Word.** Open the file and *Save As → Word Template (.dotx)* to make it a
template, or simply copy it for each new document. Use the Styles pane, never
manual formatting.

**Google Docs.** A Google file cannot be generated from this repo; import the
.docx once and keep the import as the team's template:

1. Drive → *New → File upload* → `thichhoc.docx` (or `giay-tieu-de.docx`).
2. Open it with *Google Docs*, then *File → Save as Google Docs*.
3. Fonts: *Font menu → More fonts* → add **Be Vietnam Pro** and **Bricolage
   Grotesque** (both are Google Fonts), so the imported styles show in their
   real faces.
4. *Format → Paragraph styles → Options → Save as my default styles* to carry
   Normal and Heading 1–3 into new documents.
5. Put the converted file in the shared drive's template folder (or submit it to
   the Workspace template gallery) and make copies from there.

Google Docs keeps the paragraph styles, colours and the header/footer, but has
no table styles: tables come in with their borders as drawn on the sample, and
new tables take Docs' default — copy the sample table instead. The công văn
should stay a Word file: Docs' Times New Roman metrics and table handling move
the Nghị định 30 layout.

## 6. Adding a template

A template is `{ name, label, family, fields, required, compose(spec) }` in
`packages/documents/src/templates/`, registered in `templates/index.js`;
`compose` returns `{ html, options }` (options go to `@thichhoc-org/print`). Style
it in `styles/documents.css` with token variables only (the test fails on a raw
colour or length), add a sample in `examples/`, run
`pnpm --filter @thichhoc-org/documents examples`, and look at every page of the PNG
preview, also in grey (`pdftoppm -gray`).
