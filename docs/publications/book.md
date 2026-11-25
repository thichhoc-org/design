# Books — the design guide

How a thichhoc book looks in print and on screen, and how it is made: a
directory of Markdown chapters plus one `book.yaml` goes through
`@thichhoc-org/book` and comes out as two print-ready PDFs — the interior and the
cover spread — and, optionally, a web edition of the same text. The book is
built on the print foundation ([print.md](../print.md)) and on
`@thichhoc-org/markdown`; this guide covers only what a book adds.

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once
pnpm --filter @thichhoc-org/book book examples/ham-so -o /tmp/ham-so --web
# → noi-dung.pdf (interior), bia.pdf (cover), web/index.html
```

The sample `packages/book/examples/ham-so/` (two chapters of a Grade 10 maths
handbook, every element used at least once) is committed with its PDFs and a
PNG of every spread in `dist/previews/`. Its publisher, ISBN and legal lines
are placeholders: the ISBN has a valid check digit but is not assigned.

## 1. Principles

- **A book is read for hours.** Body text is 10.5 pt on a 1.5 line, justified,
  never hyphenated, 65–75 characters a line on the default trim. Nothing on a
  text page is smaller than 9.5 pt.
- **Ink for text, accent for marks.** As everywhere in print: the accent
  colours rules, bars and the chapter number, never text or a fill behind
  text. Every interior page reads in grey; the sample is checked in grey too.
- **The page number is a fact.** Contents, index, cross-references
  (`xem trang 14`), answer references and note back-links all print the real
  page, computed from the PDF itself (section 7), never typed by hand.
- **Spreads, not pages.** A book is seen two pages at a time. Openers start on
  a right-hand page, running heads mirror, margin notes go to the outside.
- **One source, two editions.** The same Markdown makes the printed book and
  the web edition; nothing is written twice.

## 2. Trim sizes and the page grid

Trim sizes are `tokens.page` entries; margins are `[top, outside, bottom,
inside]` in mm.

| `format:` | Trim | Margins (top · outside · bottom · inside) | For |
|---|---|---|---|
| `book` (default) | 170 × 240 mm | 20 · 16 · 22 · 20 | the usual Vietnamese textbook / reference size (17 × 24 cm) |
| `a5` | 148 × 210 mm | 14 · 12 · 16 · 14 | pocket handbooks, short readers |
| `a4` | 210 × 297 mm | 18 · 15 · 18 · 15 | workbooks with writing space |
| `b5` | 176 × 250 mm | 20 · 16 · 22 · 20 | when a printer's stock asks for it |

**The gutter grows with the book.** A perfect-bound book swallows part of its
inside margin in the spine, more the thicker it gets. The inside margin gains
`print.book-gutter-step` (2 mm) for every started 100 pages past the first
100: a 96-page book keeps 20 mm, a 180-page one gets 22 mm, a 320-page one
26 mm (`gutterExtra()`, `bookMargins()`). The page count comes from the
previous layout pass, so this costs nothing extra.

The text block is one column. Margin notes live in the outside margin
(section 4) — on the default trim it is 16 mm, enough for a short note in
9.5 pt; longer asides belong in a `note` box.

## 3. Type

All sizes are `tokens.printText` (pt), faces from `tokens.font`:

| Role | Token | Size / line | Face |
|---|---|---|---|
| Cover title | `cover` | 40 / 1.05 | display |
| Chapter and part title, title page | `display` | 28 / 1.1 | display |
| Section `##` | `h2` | 15 / 1.2 | display |
| Subsection `###`, half title, cover subtitle | `h3` | 12.5 / 1.25 | display |
| Contents chapter line, box titles, index letters | `title` | 11.5 / 1.3 | display |
| Body, lists, tables | `body` | 10.5 / 1.5 | body |
| Labels ("CHƯƠNG", "PHẦN", "ĐỊNH NGHĨA 2.1") | `label` | 10, 600, letter-spaced caps | body |
| Captions, margin notes, answers, index, copyright page | `small` | 9.5 / 1.4 | body |
| Chapter notes | `footnote` | 9.5 / 1.35 | body |
| Running heads and folios | `running-head` | 9.5, 500 | body |

Vertical space is a multiple of the body line (`--bk-line`): 1.5 lines before
a section, half a line after a paragraph, five lines of sink above a chapter
title.

## 4. Running heads and folios

- **Verso (left, even) pages** carry the chapter — `Chương 2 · Hàm số bậc hai`
  (the chapter's `short:` title when it has one).
- **Recto (right, odd) pages** carry the current section — `2.3 Bảng biến
  thiên`, the last section started on or before that page.
- Heads sit on the outside edge, folios at the foot on the outside edge.
- **No head on openers** (half title, title page, part and chapter openers,
  the first page of contents, preface, answers, index), **no folio** on the
  half title, title page, copyright page, part openers, blank pages and the
  colophon — the usual practice; they still count.
- **Folios are continuous arabic numerals from the half title**, so the page
  number printed equals the PDF page number, which is what a printer's
  imposition and the National Library's page count ("24 tr.") use. Roman
  front matter is not used.

Blank pages that a recto start needs are inserted by the book (Chromium does
not honour `break-before: right` with a blank page) and carry nothing.

## 5. Interior elements

### Openers

- **Part opener** — recto, "PHẦN MỘT" label over the part title, the reverse
  page left blank.
- **Chapter opener** — recto, sunk five lines: "CHƯƠNG" label, the chapter
  number large in accent, the title in `display`, an accent bar under it. The
  body starts on the same page.

### Lesson structure

A chapter follows the lesson order of thichhoc content: **Mục tiêu**
(`::: objectives`) → the knowledge in numbered sections → **Ví dụ** → **Bài
tập** → **Tóm tắt** (`::: summary`). The order is a convention of the
authors, not enforced.

### Blocks

`::: kind [#id] [title]` … `:::` in a chapter:

| Kind | Printed as | Numbered |
|---|---|---|
| `objectives` | "Mục tiêu": accent bar above, rule below | — |
| `summary` | "Tóm tắt", the same frame, closing the chapter | — |
| `note` | "Lưu ý" callout, accent bar left | — |
| `tip` | "Mẹo" callout, accent bar left | — |
| `definition` | "Định nghĩa 2.1 — title", outlined box | per chapter |
| `theorem` | "Định lý 2.1 — title", outlined box with an accent bar left | per chapter |
| `example` | "Ví dụ 2.1 — title"; a `solution` inside it prints "Lời giải" | per chapter |
| `figure` | image, caption under it "Hình 2.1. …" | per chapter |
| `table` | Markdown table, caption above it "Bảng 2.1. …" | per chapter |
| `listing` | a fenced code block in the mono face, caption "Đoạn mã 2.1. …" | per chapter |
| `exercises` | "Bài tập" list numbered 1, 2, …, ends with "Đáp án: trang N" when the book has an answer section | — |
| `answers` | answers to the exercises just above; moved to the answer section at the back (or printed in place with `answers: false`) | — |
| `margin` | a margin note in the outside margin, beside the paragraph it follows, side chosen by the page it lands on | — |

Boxes never fill behind text; they are outlines in `rule-strong` or an accent
bar. A box title never ends a page (`break-after: avoid`).

### Inline syntax

| Write | Gets |
|---|---|
| `{#id}` after a heading | a stable id to refer to (otherwise derived from the title) |
| `[@id]` | "Định lý 1.2", "Hình 2.1", "Mục 2.3" — the label of what `id` is |
| `[@id, trang]` | the label and the page it is on, "Định lý 1.2 (trang 14)" (on the web: the link only) |
| `{{term}}` | the term, and an index entry pointing at this place |
| `{{term => Entry}}` | the same, filed under another entry |
| `[^id]` … `[^id]: text` | a numbered note (section 6) |

Sections `##` are numbered `2.1`, `2.2`; `###` are not. A chapter's YAML front
matter may set `short:` (running head) and `id:`.

## 6. Notes: chapter endnotes, not foot-of-page footnotes

Chromium cannot place a note at the foot of the page its reference lands on
(no `float: footnote`). Instead of a fragile simulation, notes are numbered per
chapter and printed at the **end of the chapter** under a short rule, each
followed by "(tr. 14)", the page of its reference, so the reader finds the way
back; the reference is a superscript number. Books for this audience have few
notes, and a note that matters belongs in a `note` box or a margin note. If a
future Chromium ships `@footnote`, only `book.css` and the note markup change.

## 7. How page numbers are computed

Every page number a book quotes comes from a two-pass layout in
`@thichhoc-org/print` (`locate`, `pageText`, `printSettled`; see
[print.md](../print.md#page-numbers-a-document-quotes-locate-pagetext-printsettled)):

1. **Pass 1** prints the book with "00" wherever a page number goes (so the
   text it displaces has about the right width) and reads back the page of
   every element with an id from the PDF's named destinations.
2. **Pass 2** fills the contents, index, cross-references, answer references
   and note back-links; picks the side of each margin note; inserts the blank
   pages needed for recto starts; grows the gutter for the page count; and
   hands the running head and folio of every page to the print engine as
   `pageText`.
3. It stops when no element moved page — two passes for a book whose numbers
   keep their width, at most four.

## 8. Front and back matter

In order, each starting on the side given:

| Page | Side | Contents |
|---|---|---|
| Half title | recto (p. 1) | the title only |
| Title page | recto (p. 3) | series label, title, subtitle, authors; publisher and the thichhoc lockup at the foot |
| Copyright page | verso of the title page | cataloguing-in-publication block (`cataloguing:`), ISBN, copyright and rights lines, edition, the partner line; legal deposit lines at the foot (`legal:` — xác nhận đăng ký xuất bản, quyết định xuất bản, nộp lưu chiểu) |
| Contents | recto | parts, chapters with their number and title, sections, back matter; page numbers right-aligned with dot leaders |
| Preface | recto | from `preface:`, signed `prefaceSignature:` |
| Part / chapters | recto | as above |
| Answers | recto | per chapter, exercise number, answer, and "tr. N" back to the exercise |
| Index | recto | two columns, grouped by Vietnamese first letter (ă, â, đ, ê, ô, ơ, ư are letters of their own; tone marks are ignored), sorted with Vietnamese collation, page ranges collapsed ("3, 7–9") |
| Colophon | last verso | "Thông tin xuất bản": the credits required by the Publishing Law (chịu trách nhiệm xuất bản, biên tập, trình bày, sửa bản in) and the print run, size and printer (`colophon:`) |

The legal lines are copy the publisher supplies; the book only places them.
Each is one quoted YAML string (a line like `địa chỉ: …` would otherwise parse
as a mapping — the build refuses it with the file and line).

## 9. Cover

One PDF of the whole wrap, laid flat: **back cover · spine · front cover**,
plus 3 mm bleed all round, crop marks, and fold marks at both spine creases
(`foldMarks` in `@thichhoc-org/print`).

- **Spine width** = ⌈pages ÷ 2⌉ × paper caliper + cover allowance, rounded up
  to 0.1 mm (`spineWidth()`). Defaults: `print.paper-caliper` 0.1 mm per leaf
  (80 g/m² offset) and `print.spine-allowance` 0.5 mm; set the printer's real
  figures in `cover.paper`. Printers quoting "pages per inch" mean a caliper of
  25.4 × 2 ÷ PPI. The sample's 24 pages give a 1.7 mm spine; 320 pages give
  16.5 mm.
- **Spine text** (title and author, reading top to bottom, plus the daisy)
  appears only from `print.spine-text-min` (6 mm, about 110 pages at the
  default caliper); thinner
  spines stay plain.
- **Front** — accent ground, series label over a pollen bar, title in `cover`,
  subtitle, authors, the lockup at the foot; the daisy motif bleeds off the
  outside edge. Text stays `print.safe` (5 mm) inside the trim and the folds.
- **Back** — the blurb (`cover.blurb`, Markdown), publisher lockup, and the
  barcode box: a white plate with the **EAN-13 of the ISBN** drawn in code
  (`ean13Svg()`: GS1 module `print.barcode-module` 0.33 mm, 22.85 mm bars,
  11/7-module quiet zones, the human-readable digits under it), the ISBN in
  the mono face over it, the price under it. The ISBN's check digit is
  verified; a wrong ISBN stops the build.
- `--cover-pages n` sizes the spine before the text is final, for a cover the
  printer needs early.

## 10. Source format

```
my-book/
  book.yaml               # everything about the book that is not a chapter
  loi-noi-dau.md          # preface
  chuong-1-….md           # one file per chapter, # title first
  hinh/…                  # images, referenced relatively
```

`book.yaml` keys (all typed in `packages/book/src/index.d.ts`): `title`,
`subtitle`, `series`, `authors`, `format`, `lang`, `keywords`, `isbn`,
`publisher {name, address}`, `partner`, `edition`, `copyright`, `rights`,
`cataloguing[]`, `legal[]`, `preface`, `prefaceSignature`, `parts[{title,
chapters}]` or `chapters[]`, `answers`, `index`, `colophon {credits, lines}`,
`cover {blurb, price, spineAuthor, pages, paper {caliper, allowance}}`. The
sample's `book.yaml` shows every key.

Errors name the file (and line where there is one): an unknown or unclosed
`:::` block, an id used twice, a reference to an id that does not exist, a
note without its text or never referenced, answers without exercises, a YAML
mapping where a line was meant, a bad ISBN.

```js
import { loadBook, renderBook, readerDocument } from "@thichhoc-org/book";

const book = loadBook("examples/ham-so");
const { interior, cover } = await renderBook(book);   // print-ready
// interior.pdf, interior.pages, cover.pdf, cover.geometry.spine
const html = readerDocument(book, { assetBase: "/sach/ham-so/" });
```

## 11. The digital edition

**Decision: a web reader now, EPUB later.**

What thichhoc readers have is a browser, and the company's surfaces are web
and the app. The web edition (`--web`, `readerHtml()` / `readerDocument()`,
`reader.css`) is the same text on the screen tokens: light and dark themes,
the `reading` size, a centred column; contents and cross-references are links
instead of page numbers, notes link both ways ("quay lại"), the answer section
stays at the back, margin notes float beside the text on wide screens and fall
into the text on narrow ones, figures sit on a light plate so line art stays
visible in dark mode. What only paper needs is left out: the half title,
running heads, blank pages and the index (a screen has search). A course page
or the app can embed `readerHtml()` (with `@thichhoc-org/book/reader.css` and
`@thichhoc-org/markdown`'s stylesheet) directly.

**EPUB 3** is documented, not built. It is wanted only when a book is sold
through a store (Google Play Books, Apple Books). The pieces are small and
mostly exist:

1. XHTML per chapter from `readerHtml()` (serialise as XML: void elements
   closed, `epub:type` for notes, `noteref`, `toc`).
2. Math as MathML only (`@thichhoc-org/markdown` `mathOutput: "mathml"`), since
   reading systems do not run KaTeX's CSS reliably.
3. `nav.xhtml` from the contents, `content.opf` from `book.yaml` (ISBN as
   `dc:identifier`, `lang`, authors), fonts embedded (OFL allows it).
4. A zip writer with `mimetype` first and stored, no new dependency.
5. `epubcheck` in CI on the sample.

A fixed-layout PDF for screens is already there: `--screen` gives the interior
without bleed or crop marks.

## 12. Checking a book

- `pnpm --filter @thichhoc-org/book sample` rebuilds the sample and its previews
  (needs Chromium and poppler's `pdftoppm`); `check` verifies the committed
  sample matches its sources.
- Look at **every spread**, then again in grey: openers on recto, no orphaned
  box title or example heading at a page foot, no running head on openers,
  contents and index numbers matching the pages, the colophon on the last
  verso.
- On the cover: the spine width against the printer's dummy, fold marks
  centred on the spine, nothing within 5 mm of a trim or fold, the barcode
  read by a phone scanner.
- Watch for anything wider than the text block (a long formula, a wide
  table): Chromium then shrinks **every page** silently. The sample tests
  assert the page size of the PDF.
