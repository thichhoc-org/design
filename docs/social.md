# Social artwork (`@thichhoc-org/social`)

Templates for the images thichhoc publishes on Facebook, Instagram, TikTok,
YouTube and as link previews. Each template is an HTML page built only from
`@thichhoc-org/tokens` (colours, type scale, space) and `@thichhoc-org/brand` (the
lockup, the daisy, the fonts), rendered to PNG at the exact pixel
size by Playwright's Chromium. Artwork therefore uses the same palette, type and
logo as the apps, and a change to a token reaches the next render.

## Formats and safe zones

One canvas per `tokens.format` entry. `safe` is the inset `[top, right, bottom,
left]` that the platform's own UI covers; logo and text must stay inside it.
The templates add a breathing margin on top, and the renderer **refuses** to
write a PNG whose text or logo crosses the safe line.

| Format | Size | Safe inset | Where |
|---|---|---|---|
| `og` | 1200 × 630 | 40 all round | Link previews (Open Graph), Facebook link posts |
| `post-square` | 1080 × 1080 | 60 | Facebook / Instagram feed |
| `post-portrait` | 1080 × 1350 | 60 | Instagram / Facebook feed, 4:5 — the tallest a feed shows; carousels |
| `story` | 1080 × 1920 | 250 / 60 / 340 / 60 | Instagram / Facebook stories (top bar, reply field) |
| `reel` | 1080 × 1920 | 220 / 160 / 480 / 60 | Reels and TikTok covers (captions, right action rail, description) |
| `fb-cover` | 1640 × 624 | 60 / 300 / 60 / 300 | Facebook page cover — phones crop the sides; desktop floats the profile picture bottom-left |
| `avatar` | 1080 × 1080 | 160 | Profile pictures — every platform crops to a circle, which the renderer also checks |
| `yt-thumb` | 1280 × 720 | 40 | YouTube thumbnails — the duration badge covers the bottom-right, so nothing goes there |

`--safe` renders a preview with the unsafe edges hatched in red and the safe
rectangle dashed (and the crop circle for the avatar):

![reel safe-zone preview](../packages/social/examples/reel-cover.safe.png)

## Layouts

| Layout | Fields | For |
|---|---|---|
| `tip` | `eyebrow`, `title`, `body` | One idea worth saving: a study tip, a fact |
| `quote` | `body` (the quotation), `attribution` | A proverb or a line worth quoting |
| `title` | `eyebrow`, `title`, `body` | Covers: reel/TikTok cover, YouTube thumbnail, the first slide of a carousel |
| `list` | `eyebrow`, `title`, `items` (1–6), `start` | Numbered steps; with one item per slide, a carousel |
| `announcement` | `eyebrow`, `title`, `body`, `cta` | A new post, an event, a release |
| `collection` | `eyebrow`, `title`, `items` (0–3 chips), `badge` ("48 đề"), `sheet`, `cta` | Link preview (`og` only) of a set of exams or documents: text left, a stack of exam sheets right with the count on a pollen sticker; teal by default |
| `mark` | `title` (optional tagline) | The brand itself: avatar, page cover |
| `spotlight` | `eyebrow`, `title`, `cta` | Link preview (`og` only) laid out inside the canvas's middle square: Facebook cuts that square out when it shows a link small (comments, Messenger), so logo, title and pill all survive; a daisy at each side |
| `lesson` | `eyebrow`, `start` (big numeral), `title`, one of `formula` / `code` / `board`, `body` | One point of a lesson carousel: a worked formula, a code listing, a chess position |

### Lesson blocks: formulas, code, chess

- **Math** — `$TeX$` (inline) and `$$TeX$$` (display) work in every text field
  of every layout. They are set by `renderMath` from `@thichhoc-org/markdown`
  (decimal comma, MathML beside the HTML) and KaTeX's stylesheet is inlined only
  on slides that have math; its fonts are served like the brand faces. TeX that
  does not parse is an error, never published. In JSON every `\` is doubled.
- **`formula`** — up to 6 lines (`\n`), each mixing text and `$TeX$`, in a
  block with the pollen bar: `"Vế trái: $\\sqrt{4} = 2$\n$2 \\neq -2$"`.
- **`code`** — up to 12 lines in the mono face, whitespace kept.
- **`board`** — a FEN position drawn with the standard **Cburnett** pieces
  (SVG, BSD — `src/pieces/cburnett/LICENSE.md`), never Unicode glyphs. Marks
  follow chess.com: `highlight` washes squares yellow (the move just played),
  `marked` washes them red (a king in check, a hanging piece), `arrows`
  (`["a1a8"]`, at most 4) draws orange arrows; `flip` shows Black's side.
  Coordinates sit inside the edge squares in the other square's colour.
  A board slide **without `body`** (a puzzle, a position to study) draws the
  board at the full text width on portrait and tall canvases, so it reads in a
  feed; with `body` it stays at 62 % of the canvas to leave room for the text.

Themes: `paper` (light UI palette), `teal` (the logo's tile colour, petal type),
`ink` (the dark UI palette) and `notebook`: a white page ruled in *ô ly*, the
squared paper of a Vietnamese school notebook (a large square of four small
ones, in faint accent lines), with paper's colours and **every word in Be
Vietnam Pro**, headings included (example `meme-vo-o-ly`). The Thích Học page
(Facebook, Instagram) posts in `notebook` only. Every text colour of every theme is
contrast-checked in the tests, and every word on a canvas is WCAG *large text*
(the renderer refuses anything smaller), so 3:1 is the floor everywhere.

Text accepts `*emphasis*`, drawn in the accent (paper, ink, notebook) or underlined in
pollen yellow (teal). Use a non-breaking space (` ` in JSON) to keep a name
such as `Mặt Trăng` on one line. Long text is shrunk step by step (down to
60 %) until it fits; text that still does not fit is an error, never a crop.

### Brand rules the templates apply

- The lockup sits **top-left**, inside the safe zone, at about a quarter of the
  canvas width — light lockup on paper and notebook, dark lockup on teal and ink.
- The background daisy is the **logo's own flower** (`daisySvg`: white petals,
  teal shadow, gold centre), faded to 25 % on paper, 22 % on notebook, 28 % on teal and 12 % on ink,
  large and cropped by the canvas edge. The outline motif (`motifSvg`) is **not
  used on social artwork**: a colourless outline daisy reads as a different
  mark.
- Pollen yellow is decoration only: the bar before the eyebrow, the quotation
  mark, the emphasis underline on teal. Never a text colour.
- No raw colours or sizes in `styles.css`: token variables times unitless
  factors (a test enforces it).

See [brand.md](brand.md) for the logo rules themselves.

## Writing a spec

JSON:

```json
{
  "format": "post-square",
  "layout": "tip",
  "theme": "paper",
  "eyebrow": "Mẹo học",
  "title": "Tự kiểm tra *nhớ lâu hơn* đọc lại",
  "body": "Gấp sách lại và thử nhớ xem mình vừa học gì."
}
```

or Markdown with YAML front matter — the body becomes `body`, or `items` when
it is a list:

```markdown
---
format: post-square
layout: quote
theme: teal
attribution: Tục ngữ Việt Nam
---
Học thầy không tày *học bạn*.
```

A carousel is one spec with `slides`: each slide inherits the top-level fields
and overrides its own; slides are numbered (`02 / 04`) and carry a swipe hint.
See `packages/social/examples/carousel-tu-vung.json`.

## Rendering

```bash
pnpm --filter @thichhoc-org/social exec playwright install chromium   # once per machine
# or use a Chromium/Chrome already installed (containers, CI):
THICHHOC_CHROMIUM=/usr/bin/chromium pnpm --filter @thichhoc-org/social render spec.json
pnpm --filter @thichhoc-org/social render path/to/spec.json            # → path/to/spec.png
pnpm --filter @thichhoc-org/social render a.json b.md --out out/ --safe --html
```

- `--out <dir>` — where to write (default: next to each spec). Relative paths
  are resolved from the directory you ran pnpm in.
- `--safe` — also write `<name>.safe.png` with the safe-zone overlay.
- `--html` — also write `<name>.html` to open and tweak in a browser.

Before each screenshot the renderer checks that every font loaded, the text
fits, every word is large text, and logo and text are inside the safe zone (and
the avatar circle). Fonts come only from `@thichhoc-org/brand/fonts` through local
`@font-face`, every other request is blocked, and the page is drawn at device
scale 1 with hinting off — so a spec renders the same on every machine, up to
the operating system's antialiasing.

## Examples

`packages/social/examples/` holds a spec and its PNG for every format and
layout (a blog OG card, a tip, a quote in Markdown, a list, a four-slide
carousel, a lesson carousel with formulas, code and a chess board, a story, a reel cover, a YouTube thumbnail, a Facebook cover, an
avatar), plus `.safe.png` previews.

```bash
pnpm --filter @thichhoc-org/social examples      # re-render all of them
pnpm --filter @thichhoc-org/social test:render   # every format × layout, in Chromium
```

CI has no browser, so `pnpm check` does not re-render: it rebuilds each
example's HTML and compares its hash, and the PNG's own hash, with
`examples/stamp.json`. A template, token or brand change that was not
re-rendered, a hand-edited PNG, or a PNG without a spec fails the check.
