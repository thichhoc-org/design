# Slides (`@thichhoc-org/slides`)

Lessons, webinars, pitches and internal decks in one look. A deck is a
Markdown file — one `---` per slide — and becomes:

| Output | How | For |
|---|---|---|
| **HTML deck** | `thichhoc-slides build deck.md` | presenting: keyboard, presenter view with notes and a timer, works from disk |
| **PDF** | `thichhoc-slides pdf deck.md` (through `@thichhoc-org/print`) | sending, printing, archiving |
| **PNG** of one slide | `thichhoc-slides png deck.md --slide 4` | social posts, thumbnails, chat |
| **PPTX template** | `templates/thichhoc-slides.pptx` | people who build decks by hand in PowerPoint or Google Slides |

Samples, rendered and committed slide by slide:
[a lesson](../../packages/slides/examples/bai-giang-luc-hap-dan/) (paper, 15
slides) and [a company deck](../../packages/slides/examples/gioi-thieu-thichhoc/)
(ink, 10 slides), each with its PDF and a PNG of every slide.

| | | |
|---|---|---|
| ![title](../../packages/slides/examples/bai-giang-luc-hap-dan/png/01.png) | ![content](../../packages/slides/examples/bai-giang-luc-hap-dan/png/04.png) | ![figure](../../packages/slides/examples/bai-giang-luc-hap-dan/png/08.png) |
| ![stat](../../packages/slides/examples/bai-giang-luc-hap-dan/png/09.png) | ![exercise](../../packages/slides/examples/bai-giang-luc-hap-dan/png/14.png) | ![ink](../../packages/slides/examples/gioi-thieu-thichhoc/png/06.png) |

## The canvas: 16:9, grid and safe area

A slide is the `slide` page of `tokens.page`: **338.67 × 190.5 mm**
(13.333 × 7.5 in, the widescreen page of PowerPoint, Keynote and Google
Slides), laid out as 1280 × 720 CSS px and exported at its `raster` size,
**1920 × 1080**. Every size below is given at 1920 × 1080. The same layout is
used on screen, in the PDF and in the PNG — only the pixel density changes, so
a line breaks in the same place everywhere.

```
 ┌──────────────────────────────────────────────────────────────┐
 │  72 safe area (tokens.page.slide.margin, 12.7 mm)            │
 │   ┌──────────────────────────────────────────────────────┐   │
 │   │ 112 / 96 text frame                                  │   │
 │   │  eyebrow · title                                     │   │
 │   │  ┌────────────── 12 columns, 40 gutter ───────────┐  │   │
 │   │  │ body: 12 · 6 + 6 (columns) · 7 + 5 (figure,    │  │   │
 │   │  │ exercise)                                      │  │   │
 │   │  └────────────────────────────────────────────────┘  │   │
 │   │  [logo 42] footer text ····················· 07 / 15  │   │
 │   └──────────────────────────────────────────────────────┘   │
 └──────────────────────────────────────────────────────────────┘
```

- **Safe area: 72 px** on every side (12.7 mm, `tokens.page.slide.margin`).
  Projectors overscan and video calls crop; nothing but a full-bleed
  background or image crosses it.
- **Text frame:** the safe area plus 40 px left and right and 24 px top and
  bottom — 112 / 96 px from the edges. Text, logo and slide number live here.
- **Grid:** 12 columns across the 1696 px frame, 40 px gutter (four steps of
  10 px: the 4 px space unit × the projection scale). Layouts use the full
  width, halves (two columns, 80 px apart) or 7 + 5 (figure + text, question +
  answer).
- **Vertical:** teaching slides (content, agenda, columns, figure, math, code,
  table, exercise) start at the top, under the title — the eye returns to the
  same place on every slide. Title, section, big number, quote and closing sit
  in the middle.

## Type for projection

The UI type scale times the **projection scale, 2.5** (`PROJECTION`): the 16 px
`body` token becomes 40 px. Every size is a token × a factor in `slides.css`;
nothing is typed in by hand.

| Role | Token × | px at 1920 | pt in PPTX | Used for |
|---|---|---|---|---|
| Big number | `display` × 2.5 × 1.9 | 266 | 133 | the stat layout |
| Display | `display` × 2.5 | 140 | 70 | title, section, closing (Bricolage Grotesque 600) |
| Quote | `h2` × 2.5 × 1.1 | 82.5 | 41 | the quote layout |
| Formula | `body` × 2.5 × 2 | 80 | — | display math |
| Slide title | `h2` × 2.5 | 75 | 37.5 | every teaching slide |
| Sub-heading | `h3` × 2.5 | 55 | 27.5 | `###` inside a slide |
| Lead | `lead` × 2.5 | 47.5 | 24 | subtitle, agenda items, contact |
| **Body** | `body` × 2.5 | **40** | 20 | bullets and paragraphs |
| Dense | `small` × 2.5 | 32.5 | 16 | tables, code, figure text, captions on images |
| Small | `caption` × 2.5 | 30 | 15 | footer, eyebrow, figure captions, sources |

**Nothing on a slide is under 28 px** (`MIN_TEXT_PX`), body is 40 px. The
exporter measures every text node in the laid-out page and refuses the PDF or
PNG otherwise (math sub- and superscripts follow their formula). A slide whose
content does not fit its frame, a code line or table wider than the frame, is
also refused, with the slide number — **split the slide, never shrink the
type.** As a rule of thumb: a title and at most five bullets of one line, or a
table of six rows.

Vietnamese never hyphenates; `@thichhoc-org/markdown` keeps `Hình 1`, `5 cm` and a
formula with its punctuation together. Titles use `text-wrap: balance`, body
text `pretty`.

## Backgrounds: paper, teal, ink

| Theme | Colours | When |
|---|---|---|
| **paper** (default) | `paper` background, `ink` text, `accent` emphasis | Teaching. Lit classrooms, projectors that wash out dark backgrounds, PDFs that get printed. |
| **teal** | `brand.teal` background, `brand.petal` text, `accent-soft` secondary | **Structure only:** the title, section dividers, one quote, the closing. Never dense text, tables or code. |
| **ink** | the dark UI palette (`color.dark`) | Dark rooms, stages, webinars watched on screens. Set for the whole deck (`theme: ink`), not slide by slide. |

`theme: paper | ink` in the front matter sets the content slides; teal
moments stay teal either way. A slide can override with
`<!-- theme: … -->`. The full-bleed image layout sits on ink.

Every text on a slide is WCAG *large text* (≥ 28 px), so 3:1 is the floor;
body text on paper and ink keeps the UI's 4.5:1 (a test checks every pair).
Pollen yellow is decoration only — the bar before the eyebrow, the quotation
mark, the progress line — never text. No meaning by colour alone: the answer
of an exercise is labelled "Đáp án", not only tinted.

## The logo

Drawn only by `@thichhoc-org/brand` (`lockupSvg`), never by hand:

- **Title and closing:** the lockup top-left of the text frame, **72 px** high.
- **Every other slide:** the lockup in the footer, bottom-left, **42 px** high
  (the tile stays above the 24 px minimum), followed by the deck's footer text;
  the slide number `07 / 15` sits bottom-right in JetBrains Mono.
- **Full-bleed image:** no logo, no footer — the picture is the slide.
- Light lockup on paper; dark lockup (bare daisy, petal type) on teal and ink.
- Keep the clear space (half the mark's width); the footer leaves 30 px
  between the lockup and its text.

## The motif (shared with `@thichhoc-org/social`)

The same daisy outline as the social templates (`motifSvg`, stroke 3), the
same rule: large, quiet, **cropped by the edge**, in a tint one step from the
background — `brand.shadow` on teal (`rule` on paper/ink if a slide asks for
it). It sits bottom-right on the title, section and closing slides, and
bottom-left on the quote, where the text is on the right. Never on a teaching
slide, never as a stand-in for the logo, never next to the logo at a similar
size. A deck cover and its social posts therefore read as one family.

## Layouts

| Layout | Write | Inferred when |
|---|---|---|
| `title` | `# Title` + a line under it; eyebrow, author, date from the front matter | first slide |
| `agenda` | `## Title` + a numbered list (two columns above four items) | — (`<!-- layout: agenda -->`) |
| `section` | `# Section` (+ a line); eyebrow "Phần N", numbered automatically | only a `#` heading |
| `content` | `## Title` + text and bullets | default |
| `columns` | `## Title`, left column, a line `\|\|\|`, right column; `###` heads a column | a `\|\|\|` line |
| `image` | `![description](file)` alone; optional `## title` + a line, shown on a solid card | only an image |
| `figure` | `## Title`, `![description](file "Hình 1. Caption")`, text beside it | an image with text |
| `stat` | `# 3 tỉ lần`, a line saying what it means, a source | — (`<!-- layout: stat -->`) |
| `quote` | `> The quotation` and `> — Who` | only a blockquote |
| `math` | `## Title`, `$$ … $$`, then what the symbols mean | a `$$` block |
| `code` | `## Title`, a fenced code block | a code block |
| `table` | `## Title`, a Markdown table, a note | a table |
| `exercise` | `## Title`, the question and choices, a line `???`, the answer | a `???` line |
| `closing` | `# Cảm ơn` + a line; the front matter's `contact` lines | — (`<!-- layout: closing -->`) |

## Writing a deck

```markdown
---
title: Lực hấp dẫn                  # required: the PDF title
subtitle: Vì sao Mặt Trăng không rơi xuống Trái Đất?
eyebrow: Vật lí 10 · Bài giảng mẫu
author: thichhoc.com
date: Tháng 11/2026
footer: Lực hấp dẫn · Vật lí 10      # in every footer
theme: paper                        # paper | ink
duration: 40                        # minutes: the presenter view counts down
contact: [contact@thichhoc.com, thichhoc.com]
---

# Lực hấp dẫn

Vì sao Mặt Trăng không rơi xuống Trái Đất?

Note: what to say — speaker notes run from "Note:" to the end of the slide.

---

<!-- layout: stat; theme: teal; eyebrow: Số liệu -->
# 3 tỉ lần

Trái Đất kéo bạn mạnh hơn lực hút giữa hai bạn ngồi cạnh nhau.
```

- `---` on its own line starts a slide (never inside a code fence or a `$$`
  block). Setext headings do not exist in a deck: write `##`.
- Directives go in an HTML comment: `layout`, `theme`, `eyebrow`, `footer`,
  `chrome: none` (no footer on this slide), separated by `;`.
- Math is TeX between `$…$` / `$$…$$`, rendered by KaTeX before printing; use
  `\cdot` rather than `·` inside formulas, and `\text{…}` for words.
- Images are files beside the deck, referenced relatively; each needs a
  description (`![what it shows](file.svg)`), which is its alt text. SVG text
  is drawn with whatever font the viewer has — keep labels on the slide, not
  in the SVG.
- Raw HTML is escaped (the deck is sanitised by `@thichhoc-org/markdown`).

## The HTML deck

`thichhoc-slides build deck.md -o out/` writes `out/index.html` (the slides,
the styles and a small runtime inline, no framework), `out/assets/` (the
brand fonts with their OFL licences, KaTeX's fonts) and the deck's images.
Open it from disk or any static host.

| Key | |
|---|---|
| → ↓ Space PageDown Enter | next step (an exercise's answer), then next slide |
| ← ↑ PageUp Backspace | back |
| Home / End, a number + Enter | first, last, go to slide |
| F | full screen |
| S | **presenter view** in a second window: current and next slide (or "next step: show the answer"), speaker notes, elapsed time and the time left from `duration`, the clock; T pauses, R resets the timer |
| B or . | black screen |
| ? | the keys |

The audience and presenter windows follow each other (`postMessage`, so it
also works from `file://`). The position is in the URL (`#7`, `#7.1` for the
revealed step), so a reload or a link lands on the same slide. Slides scale to
any window with letterboxing; swipes work on touch screens. Printing from the
browser gives one slide per page in its final state, but the PDF below is the
reference.

## PDF and PNG

```bash
pnpm --filter @thichhoc-org/slides slides pdf  path/to/deck.md               # → deck.pdf
pnpm --filter @thichhoc-org/slides slides pdf  path/to/deck.md --no-answers  # handout: questions only
pnpm --filter @thichhoc-org/slides slides png  path/to/deck.md --slide 9 -o so-lieu.png
pnpm --filter @thichhoc-org/slides slides png  path/to/deck.md               # every slide → deck-png/NN.png
pnpm --filter @thichhoc-org/slides slides build path/to/deck.md -o /tmp/deck
```

```js
import { loadDeck, openExporter, buildDeck } from "@thichhoc-org/slides";

const { deck, baseDir } = loadDeck("bai-giang.md");
const ex = await openExporter();             // one Chromium for the batch
try {
  const { pdf, pages } = await ex.pdf(deck, { baseDir });
  const png = await ex.png(deck, 9, { baseDir });       // 1920 × 1080
} finally {
  await ex.close();
}
buildDeck(deck, { outDir: "out", baseDir });
```

The PDF is printed by `@thichhoc-org/print` on the `slide` page with no margins:
fonts embedded and subset, tagged, deterministic bytes, nothing fetched. An
exercise prints twice — the question, then the same slide with its answer —
unless `answers: false` (`--no-answers`). The PNG is the same page drawn at
the raster size by `@thichhoc-org/print`'s `png()`. Both refuse a slide that does
not fit, text under 28 px, a missing image or a character the brand fonts
lack.

## PowerPoint and Google Slides

`packages/slides/templates/thichhoc-slides.pptx` is generated from the tokens
by `pptxgenjs` (MIT): one slide master per layout — Trang bìa, Mục lục, Chia
phần, Nội dung, Hai cột, Chỉ tiêu đề (tables, formulas, code), the same three
on ink, Ảnh tràn viền, Hình + chú thích, Con số lớn, Trích dẫn, Câu hỏi, Kết
thúc — with placeholders where the HTML layouts put their parts, the logo and
slide number where the HTML deck puts them, and one example slide per layout.
The theme's colour scheme is the tokens' (dk1 `ink`, lt1 `paper`, dk2
`brand.shadow`, lt2 `paper-shade`, accent1 `accent`, accent2 `brand.teal`,
accent3 `pollen`, accent4 `leaf`, accent5 `success`, accent6 `danger`) and its
fonts Bricolage Grotesque / Be Vietnam Pro, so the pickers offer the brand.
Sizes are the projection scale in pt (body 20 pt, title 37.5 pt, footer
15 pt). The teal backgrounds with the motif are PNGs rendered from the HTML
layouts (`templates/backgrounds/`), so the two cannot drift.

- **PowerPoint / Keynote:** install the three faces from
  `packages/brand/fonts/` first (OFL). Open the file, delete the example
  slides, *File → Save as → PowerPoint Template (.potx)*. New slides: *Home →
  New Slide* and pick a layout. Reveal an exercise's answer with *Animations
  → Appear* on the answer box.
- **Google Slides:** we cannot create Google files from this repo, so the
  route is an import. Upload the `.pptx` to Drive, *Open with → Google
  Slides* (or, in an existing deck, *File → Import slides*, tick "Keep
  original theme"). The masters and layouts arrive as the deck's theme
  (*Slide → Edit theme* shows them); both brand faces are Google Fonts, so
  nothing is substituted. Keep that file in a shared drive as the team's
  starting deck and use *File → Make a copy*.

Regenerate after a token or layout change: `pnpm --filter @thichhoc-org/slides
examples` (it re-renders the backgrounds, the samples and the template).

## Checks and CI

```bash
pnpm --filter @thichhoc-org/slides test          # parsing, layouts, token-only CSS, contrast, type floor, PPTX (no browser)
pnpm --filter @thichhoc-org/slides test:render   # Chromium: PDFs, PNGs, overflow and missing-file refusals
pnpm --filter @thichhoc-org/slides examples      # re-render the samples, backgrounds and the PPTX
```

`pnpm check` (CI, no browser) runs `examples --check`: every committed PDF and
PNG must match the HTML it was rendered from and its recorded hash
(`examples/stamp.json`, as in `@thichhoc-org/social`), and the PPTX is rebuilt and
compared byte for byte.

Not yet: syntax highlighting in code slides (code is set in one colour),
fragment-by-fragment bullets (only an exercise's answer is a step), and an
automated render of the PPTX itself (checked structurally; open it in
PowerPoint or Google Slides after a change to the template code).
