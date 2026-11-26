# Print: paged documents and PDF

Exams, books, handouts, worksheets and slide PDFs are all paged documents. They
share one layer, so each publication type is only a template on top of it:

| Package | What it does | Runs in |
|---|---|---|
| `@thichhoc-org/tokens` | page sizes, margins, bleed, crop marks and the pt type scale (`page`, `print`, `print-text`), `print.css` | anywhere |
| `@thichhoc-org/markdown` | Markdown + `$…$` / `$$…$$` TeX → sanitised HTML, Vietnamese typesetting | browser and Node |
| `@thichhoc-org/print` | HTML or Markdown → PDF with Playwright's Chromium; CLI `thichhoc-print` | Node |

The exam renderer (paper, answer sheet, key), books, documents and slides build
their HTML and hand it to `@thichhoc-org/print`. Nothing in this layer knows what an
exam or a book is.

## Quick start

```bash
pnpm install
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once per machine
pnpm --filter @thichhoc-org/print print examples/phieu-hoc-tap.md -o /tmp/phieu.pdf
```

### CLI

```
thichhoc-print <input.html|input.md> [options]

  --format <name>   a4 (default), a5, book (17 × 24), b5, slide
  -o, --out <file>  the PDF (default: <input>.pdf beside the input)
  --title <text>    PDF title (default: <title>, else the first <h1>)
  --css <file>      a template stylesheet, loaded after the base styles
  --header "l|c|r"  running head, e.g. "thichhoc.com||Mã đề 101"
  --footer "l|c|r"  running footer (default "||Trang {page}/{pages}"); none removes it
  --duplex          double-sided: mirrored margins, outside slots
  --print-ready     bleed + crop marks, for a trimmed product
  --date <iso>      stamp a creation date (default: none → deterministic bytes)
```

Images and other files the document links (`<img src="hinh-1.svg">`,
`![Hình 1](hinh-1.svg)`) are read from the input's directory.

### JS API

```js
import { renderPdf, openPrinter, PrintError } from "@thichhoc-org/print";

// One document.
const { pdf, pages, title } = await renderPdf(
  { markdown: "# Phiếu học tập\n\n**Câu 1.** Tính $\\int_0^1 x^2\\,dx$." },
  {
    format: "a4",
    header: { left: "thichhoc.com", right: "Mã đề 101" },
    footer: { right: "Trang {page}/{pages}" },   // the default
    firstPage: { header: null },                  // no running head under the title block
    keywords: ["toán", "lớp 12"],
  },
);
await writeFile("phieu.pdf", pdf);

// Many documents: open Chromium once.
const printer = await openPrinter();
try {
  for (const exam of exams) {
    const { pdf } = await printer.print({ html: examHtml(exam) }, { css: EXAM_CSS, baseDir: exam.dir });
    // …
  }
} catch (e) {
  if (e instanceof PrintError) console.error(e.problems); // missing figure, font fallback…
  throw e;
} finally {
  await printer.close();
}
```

| Option | Default | |
|---|---|---|
| `format` | `"a4"` | one of `tokens.page`: `a4`, `a5`, `book`, `b5`, `slide` |
| `margin` | the format's | `[top, outside, bottom, inside]` in mm |
| `header` / `footer` | none / `{ right: "Trang {page}/{pages}" }` (none for `slide`) | `{ left, center, right }`; `{page}`, `{pages}` become counters; `null` removes |
| `firstPage` | — | `{ header?, footer? }` override for page 1 |
| `duplex` | `false` | mirror margins and left/right slots on left-hand pages: `right` = outside |
| `printReady` | `false` | page grows by the 3 mm bleed; crop marks, `BleedBox`, `TrimBox` added |
| `css` | — | the template's stylesheet, after the base styles |
| `baseDir` | — | where relative URLs resolve; nothing is ever fetched from the network |
| `title` | `<title>`, else first `<h1>` | required one way or another (accessibility) |
| `author` | `"thichhoc.com"` | |
| `subject`, `keywords` | — | PDF metadata |
| `lang` | the document's `lang`, else `"vi"` | PDF `/Lang`, `<html lang>` |
| `date` | none | stamps CreationDate/ModDate; without it the bytes are reproducible |
| `tagged`, `outline` | `true` | tagged (accessible) PDF, bookmarks from headings |
| `checkFonts` | `true` | fail when text falls back to a system font |
| `prepare` | — | a layout pass run in the page after the fonts load, before the checks and the print (the document runs no script of its own): a function or expression, e.g. pick column counts from measured widths |
| `fonts` | — | `[{ family, file, weight?, style? }]`: extra font files a template brings, served by the engine and allowed by the font check — only for a format that prescribes its own typeface (the Nghị định 30 letter of `@thichhoc-org/documents`, in Times New Roman metrics) |
| `inspect` | — | a function run in the page before printing; returned strings fail the print |

| `pageText` | — | `{ name: [page 1, page 2, …] }`: `{name}` in a header or footer prints that page's entry (see below) |
| `locate` | — | a CSS selector (`true` = `"[id]"`): the result's `locations` gives each matching element's page and position |
| `foldMarks` | — | print-ready: fold marks at these x positions (mm from the left trim), e.g. a cover's spine |

`format` may also be a computed size, `{ width, height, margin? }` in mm (a
book cover is two covers plus a spine whose width depends on the page count).

The source is `{ html }` (a body fragment or a full document — in a full
document the engine's styles go first in `<head>`, so the document's own win),
`{ markdown }` (rendered strictly: a formula that does not parse fails the
print), or a plain string (HTML).

`printer.png(source, options)` (or one-shot `renderPng`) draws the **first
page as an image**: the page box becomes the viewport (print media, the `@page`
margins as padding) at the format's `raster` size — 1920 × 1080 for `slide` —
or at `scale` device pixels per CSS px. It suits pages laid out to the full
page box: a slide, a cover. Same checks as `print()`; returns `{ png, width,
height }`.

`inspect` (an option of both) is a template's own check, a self-contained
function run inside the laid-out page before printing; each string it returns
is a problem and fails with `PrintError` — slides use it to refuse text that
overflows its frame or is under the projection minimum.

`buildDocument(source, options)` returns the exact HTML the engine prints, and
`pageCss(options)` the generated `@page` rules — useful in tests.

### Page numbers a document quotes: `locate`, `pageText`, `printSettled`

Chromium has no `target-counter()` (a TOC's page numbers, "xem trang 12") and
no `string-set` (running heads that follow the content). Both are done in
two passes, generically:

- `locate: "[id]"` — the engine adds an empty, zero-size link to every
  matching element (Chromium writes a PDF named destination only for a link
  target), and reads the destinations back: `locations[id] = { page, x, y }`,
  page from 1, x/y in mm from the top-left of the page area (inside the
  margins). Nothing visible changes and no annotation is added.
- `pageText: { head: ["", "Chương 1", …] }` with `header: { right: "{head}" }`
  — text that differs on every page, without named pages: the engine writes
  one `@counter-style` whose n-th symbol is page n's text and prints
  `counter(page, …)` in the margin box. An empty string prints nothing.
- `printSettled(printer, build)` — calls `build(locations, pass)` (null on the
  first pass) for `{ source, options }`, prints with `locate`, and repeats
  until no element changes page (rejects after 4 passes). Reserve a fixed
  width for every page number (tabular figures in a fixed box) and it settles
  in two passes.

```js
const result = await printSettled(printer, (found) => ({
  source: { html: bookHtml({ pageOf: (id) => found?.[id]?.page }) },
  options: { format: "book", duplex: true, header: { right: "{head}" }, pageText: { head: headsFrom(found) } },
}));
```

`@thichhoc-org/book` builds its contents, index, answer references, running heads
and folios this way. Footnotes at the foot of the page are still out of reach
(the text block cannot shrink by a measured amount without a layout engine of
its own); books use notes at the end of the chapter.

## Page sizes

From `tokens.page`, in mm. `margin` is `[top, outside, bottom, inside]`; on a
single-sided document outside = right, inside = left.

| Format | Size | Margins | For |
|---|---|---|---|
| `a4` | 210 × 297 | 18 · 15 · 18 · 15 | exams, worksheets, handouts, company documents |
| `a5` | 148 × 210 | 14 · 12 · 16 · 14 | booklets, short guides |
| `book` | 170 × 240 | 20 · 16 · 22 · 20 | khổ 17 × 24 — what Vietnamese printers call "B5": reference books, workbooks |
| `b5` | 176 × 250 | 20 · 16 · 22 · 20 | ISO B5, when the printer really means it |
| `slide` | 338.67 × 190.5 | 12.7 on all sides | 16:9 deck (13.333 × 7.5 in, as PowerPoint/Keynote); PNG export 1920 × 1080 |

A template that needs another page size for part of a document uses a named
page:

```css
@page ngang { size: 297mm 210mm; }
.bang-lon { page: ngang; }
```

## Typography on paper

`print.css` (from `@thichhoc-org/tokens`, loaded by the engine) gives the pt scale
as `--pt-<name>` (+ `-lh`, `-w`, `-ls`, `-face`), same roles as the screen
scale (`from` in tokens.json says which):

| Step | pt | Use |
|---|---|---|
| `display` | 28 | cover, title page |
| `h1` / `h2` / `h3` | 20 / 15 / 12.5 | document or chapter / section / sub-section |
| `title` | 11.5 | exam part headings, box titles |
| `reading` | 11 | exams, worksheets, handouts (read at a desk) |
| `body` | 10.5 | books, long documents — the base style's default |
| `label` | 10 | table headers, answer-sheet labels |
| `small`, `footnote`, `running-head` | 9.5 | notes, captions, footnotes, running heads, Trang x/y |

Nothing on paper is smaller than 9.5 pt; the token build fails below it.

**Vietnamese.** Never hyphenate (`hyphens: manual` on `:lang(vi)`; Vietnamese
breaks only between syllables). `@thichhoc-org/markdown` glues `Câu 3`, `Hình 1.2`,
`Bảng 2`, `Bài 4`, `Ví dụ 1`… and `5 cm`, `2,5 kg`, `30 °C`, `45 %` with a
no-break space, keeps punctuation after an inline formula on its line, and turns
`2,5` in TeX into a decimal comma (`2{,}5`) — Vietnamese separates coordinates
with `;`: `A(1; 2)`. `formatNumber(10000.5)` → `10 000,5` (narrow no-break
space from 10 000, decimal comma, U+2212 minus). Use these helpers in templates
for numbers the code produces.

## Colour on paper

- Text is `ink` only. `accent` is allowed for rules and marks (it prints as a
  mid grey). No meaning by colour alone.
- No backgrounds behind text on documents meant for a photocopier; outlines
  (`rule-strong`, `--print-rule` = 0.5 pt) instead of fills.
- The token build re-checks every contrast pair of the light scheme **after
  converting both colours to grey** (Rec. 601 and Rec. 709 luma, the worse of
  the two), so a pair that only colour keeps apart fails the build.

## Page breaks

The base stylesheet (`@thichhoc-org/print/base.css`, zero specificity via
`:where()`) already: keeps headings with what follows, never splits figures,
images, display math, list items, table rows or code blocks, repeats table
headers, and sets `orphans`/`widows` to 2. For templates:

| Class | Effect |
|---|---|
| `th-keep` | `break-inside: avoid` — keep this block on one page when it fits (a question) |
| `th-keep-with-next` | `break-after: avoid` — stay on the page of what follows (a part heading) |
| `th-page-break` | start a new page |
| `th-recto` | start on a right-hand page (book chapters) |

## Print-ready (trimmed products)

`printReady: true` / `--print-ready`:

1. the page box grows by `print.bleed` (3 mm) on every side, the margins by the
   same amount, so the text block stays where it was relative to the trim;
2. `--th-bleed` is `3mm` (it is `0mm` otherwise), and `--th-page-width` /
   `--th-page-height` give the page box: artwork that must reach the trim edge
   (a cover background) extends past the content area by the page margin plus
   `var(--th-bleed)` — a cover is simplest on a named page with `margin: 0`;
3. each PDF page gets a slug with crop marks at the trim corners (offset 3 mm,
   length 5 mm, 0.25 pt, registration colour), and `BleedBox` and `TrimBox`.

Keep text and logos `print.safe` (5 mm) inside the trim.

## Guarantees and checks

- **Deterministic.** The same input on the same machine gives the same bytes:
  Chromium's timestamps are removed (or set from `date`), nothing is fetched,
  JavaScript is off, every font is a committed file. Outputs can be compared in
  CI.
- **Fonts embedded and subset.** The brand faces (`@thichhoc-org/brand/fonts`) and
  KaTeX's fonts are served by the engine; Chromium embeds the glyphs used. Before
  printing, the engine asks Chromium which platform font drew each text node and
  fails if any text fell back to a system font (a character the brand faces
  lack — CJK, emoji, ✓: use math, an SVG or another character).
- **Missing files fail.** A figure that is not in `baseDir`, or any network URL,
  fails the print instead of printing a hole.
- **No client JS in the PDF.** Math is rendered by KaTeX before printing (HTML
  for the eye + MathML for the tags); JavaScript is disabled in the page.
- **Tagged PDF + metadata.** Chromium's tagged PDF (structure tree, `/Lang`)
  plus title, author `thichhoc.com`, subject, keywords.

### Known limits

- **Variable fonts become Type 3.** Bricolage Grotesque and JetBrains Mono are
  variable fonts; Chromium's PDF backend embeds a variable font at a non-default
  instance as a Type 3 font (vector glyph outlines, still subset and
  searchable). Screens and office printers do not care; some prepress
  preflights warn on Type 3. If a printer refuses, the fix is static instances
  of the two faces (fontTools `varLib.instancer`) served by the engine.
- **Italic is synthesised.** The brand files have no italic Be Vietnam Pro;
  Chromium slants the roman (used for notes only, per docs/exam.md).
- **No footnotes at the foot of the page** (`float: footnote`) — see the
  decision in [architecture.md](architecture.md#print-native-chromium-paged-media-not-pagedjs).
  Cross-reference page numbers and running heads taken from the content are
  done in two passes instead (`locate`, `pageText`, `printSettled` above).

## Tests and CI

```bash
pnpm --filter @thichhoc-org/markdown test      # sanitising, math, Vietnamese spacing (no browser)
pnpm --filter @thichhoc-org/print test         # @page rules, document assembly, pdf-lib finishing (no browser)
pnpm --filter @thichhoc-org/print test:pdf     # Chromium: real PDFs — pages, metadata, fonts, determinism
```

`test:pdf` needs Playwright's Chromium (the same Playwright version as
`@thichhoc-org/social`, so one browser download serves both) and, like
`@thichhoc-org/social`'s `test:render`, is not part of `pnpm test`. To run it in CI
the runner image needs `playwright install --with-deps chromium` (Chromium plus
its system libraries: fontconfig, libnss3, libatk, libgbm, …).
