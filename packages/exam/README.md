# @thichhoc-org/exam

The exam format and its print / static renderers. The design guide is
[docs/exam.md](../../docs/exam.md), the data format is
[schema/exam.schema.json](schema/exam.schema.json), and
[examples/](examples/) holds the reference exams every renderer must draw
(their rendered PDFs, PNGs and web page are in [examples/out/](examples/out/)).

| Document | What | Output |
|---|---|---|
| `paper` | Đề: header with the lockup, candidate line, Lưu ý box, parts, questions, `— HẾT —`, footer `thichhoc.com · Mã đề 101 … Trang x/y`; with `print.answerSheet` the phiếu trả lời follows on its own page; with `print.duplex` the paper and the sheet are each padded to an even page count ("Trang này để trống."), so the sheet is a leaf that tears off | PDF |
| `sheet` | Phiếu trả lời: Mã đề boxes, MCQ bubbles (10 rows a column), Đúng/Sai grids, short-answer cells over bubble columns | PDF |
| `key` | Đáp án: a compact table per part | PDF |
| `solutions` | Lời giải: the paper with a solution block after each question | PDF |
| `html` | The paper as one static web page: `@thichhoc-org/css` screen styles, light/dark, MathML maths | HTML |

React and Flutter exam UIs are separate (issues #20, #21); they read the same format.

## CLI

```bash
pnpm --filter @thichhoc-org/print exec playwright install chromium   # once per machine
pnpm --filter @thichhoc-org/exam exam validate examples/toan-12-giua-ki-1.json
pnpm --filter @thichhoc-org/exam exam paper examples/toan-12-giua-ki-1.json -o /tmp/de.pdf
pnpm --filter @thichhoc-org/exam exam all examples/toan-12-giua-ki-1.json -o /tmp/out
```

```
thichhoc-exam <validate|paper|sheet|key|solutions|html|all> <exam.json> [options]
  -o, --out <path>     output file (for all: a folder); default beside the input
  --date <iso>         stamp a PDF creation date (default none → same bytes)
  --asset-base <url>   html: prefix for relative figure paths
  --solutions          html: include the Lời giải blocks
```

An invalid file prints every problem with its path:

```
✗ de.json: 2 problems
  parts[0].questions[0] (Câu 1): missing "choices" — an mcq question needs its choices A, B, C…
  parts[0].questions[1] (Câu 2).figures[0]: missing "alt" — every figure needs alt text that says what it shows, for screen readers
```

## JS API

```js
import { validateExam, renderExamPdf, renderExamPdfs, examHtml, fromExamWeb } from "@thichhoc-org/exam";

const { valid, problems } = validateExam(exam);   // JSON Schema 2020-12 (ajv) + rules a schema cannot say
const { pdf, pages, warnings } = await renderExamPdf(exam, "paper", { baseDir: dirOfTheExamFile });
const docs = await renderExamPdfs(exam, ["paper", "key"], { baseDir });   // one Chromium for several
const page = examHtml(exam, { assetBase: "https://cdn.example.com/exam-123/" });
const fragment = examHtml(exam, { fragment: true }); // + @thichhoc-org/css, examScreenCss(), layoutScript() in your page
```

Validation covers the schema plus: choice/statement keys in order and unique,
the answer among the choices, a true/false key for every statement, Câu numbers
increasing within a part, only the keys of the question's type, short answers
that fit their cells and charset, right-hand figures at most 0.6 of the width,
and every formula parsing. Print reads figures from files beside the exam (it
never fetches) and reports a missing one before Chromium starts.

### Choice columns

`A B C D` take 4 columns when the widest choice fits a quarter of the line, else
2, else 1 — measured in Chromium at the printed text width (`layoutChoices`, run
in `@thichhoc-org/print`'s `prepare` pass), never counted in characters, so a choice
never wraps inside a 4- or 2-column cell. The static page runs the same function
on load and on resize; without script it shows one column.

## From thichhoc-exam-web

`fromExamWeb(card, questions, options)` maps exam-web's `ExamCard` and
`Question` rows (`exam_cards` / `exam_questions`) to this format and validates
the result:

- parts from the label prefix (`"Phần II · Câu 3"`), headings from the card's
  `parts[].title`, Câu numbers from the label;
- the `choices` record → `A, B, C…` (relettered across gaps; the answer
  follows); `parts` → true/false statements or essay sub-parts; a true/false key
  in the shapes key tables use (`ĐSĐS`, `a) Đ b) S…`, `TFTF`); `2.5` → `2,5`;
- `\vec` → `\overrightarrow`, as exam-web's renderer does; the title from the
  exam type for whole-document (`wd-`) exams, whose stored title is a file name;
- failed rows are left out; guesses and placeholders are listed in `warnings`.
  exam-web has no figure descriptions: pass `figureAlt` (and `figureSrc` to
  point at downloaded files for print), or the alt is the placeholder
  "Hình vẽ của câu n".

## Develop

```bash
pnpm --filter @thichhoc-org/exam test        # validation, HTML, adapter, stylesheets (no browser)
pnpm --filter @thichhoc-org/exam test:pdf    # Chromium: the PDFs, duplex padding, choice columns
pnpm --filter @thichhoc-org/exam examples    # re-render examples/out (needs poppler's pdftoppm for the PNGs)
pnpm --filter @thichhoc-org/exam figures     # redraw examples/figures from scripts/figures.mjs
```

`src/print.css` and `src/screen.css` hold no design values, only token
variables. The exam's own print values — bubble size and gap, bubble letter,
cell height, answer-line pitch, the heavy rule, the paper-title style — are in
`tokens.json`. The tests fail on a hex colour, a mm/pt size or a px size above 3.
Figures in `examples/figures/` are drawn by `scripts/figures.mjs` with their text
as outlines in the brand and KaTeX faces, so they look the same in an `<img>`, a
PDF and `flutter_svg`.
