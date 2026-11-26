# @thichhoc-org/css

The thichhoc look for plain HTML pages — blog posts on R2, landing pages,
one-off explainers — as **one stylesheet with no build step**. It carries the
token variables from `@thichhoc-org/tokens`, element defaults, `th-*` classes that
mirror the React/Flutter component contract (`docs/components/README.md`) and
`th-prose` for long-form reading.

Open `demo/index.html` in a browser to see every class, light and dark.

## Use

```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <!-- Fonts: Bricolage Grotesque (display), Be Vietnam Pro (body), JetBrains Mono (code).
       Google Fonts serves the vietnamese subset (ă, đ, ơ, ư, tone marks) by unicode-range. -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Bricolage+Grotesque:opsz,wght@12..96,600&family=JetBrains+Mono:wght@400;600&display=swap">

  <link rel="stylesheet" href="…/@thichhoc-org/css/dist/thichhoc.min.css">
</head>
<body>
  <main class="th-reader th-prose">
    <h1>Lực hấp dẫn</h1>
    <p class="th-lead">…</p>
    <button class="th-btn th-btn--primary">Bắt đầu</button>
  </main>
</body>
</html>
```

Without the font `<link>` (offline, or a blocked CDN) every face falls back to
the system UI font; layout and colours are unchanged. Bold is weight 600: Be
Vietnam Pro is loaded at 400–600 only, so the stylesheet never asks for 700.

**Blog posts** (thichhoc-v2 `blog/`): the blog build already injects the
site's `@font-face` rules, so a post links only the stylesheet, not Google
Fonts. Use `th-reader` for the post column — its 740px measure and 24/16px
gutters line up with the injected header and byline bar. Do not set
`html { font-size }` or style `body` as a narrow column; both leak into the
site chrome.

| File | Size | For |
|---|---|---|
| `dist/thichhoc.min.css` | ≈ 39 KB, ≈ 8 KB gzipped | every page: tokens, base, prose, layout and the everyday components |
| `dist/thichhoc.css` | ≈ 63 KB | the same, readable, with comments |
| `dist/thichhoc-extra.min.css` | ≈ 10 KB, ≈ 2.5 KB gzipped (grows with the library) | only pages that use tables, navigation, feedback or the extended data-entry classes |
| `dist/thichhoc-extra.css` | | the same, readable |

The stylesheet is split in two so a new component never slows the first paint
of every blog post. `CORE` in `scripts/build.mjs` lists the core files;
everything else lands in `thichhoc-extra`. Load the extra file **after** the
core one — it has no tokens of its own:

```html
<link rel="stylesheet" href="…/@thichhoc-org/css/dist/thichhoc.min.css">
<link rel="stylesheet" href="…/@thichhoc-org/css/dist/thichhoc-extra.min.css">
```

**Size budget:** `thichhoc.min.css` must stay under **48 KB raw and 10 KB
gzipped** (about one round trip on a slow phone connection; the stylesheet
blocks first paint); `thichhoc-extra.min.css` under 64 KB / 12 KB.
`pnpm check` fails above either. Raise a budget, or move a file into `CORE`,
deliberately and in review — never to make a build pass.

## Dark mode

Light is the default. Put `data-theme` on `<html>`:

| `data-theme` | Result |
|---|---|
| (none) or `"light"` | light |
| `"dark"` | dark |
| `"auto"` | follows the OS setting |

Native controls (scrollbars, date pickers, `<select>` popups) follow through
`color-scheme`. Elevation shadows are `none` in dark; cards and dialogs keep
their border.

## Density and motion

`data-density="compact"` (on `<html>` or any element) shrinks control
heights, list rows and the row inset for a dense view; hit targets stay
44px. `data-motion="reduce"` sets every duration token to 0, as the
`prefers-reduced-motion` query does — for an in-page setting.

## Cascade layers — your CSS always wins

Everything except the token variables sits in `@layer th` (sub-layers
`reset, base, prose, layout, components, utilities`). Any unlayered rule a
page writes beats it regardless of specificity, so `.my-card { padding: 0 }`
just works. Two `!important`s are deliberate and stay on top: `[hidden]`
always hides, and `prefers-reduced-motion` stops animations.

Element defaults use `:where()`, so a single class overrides them inside the
layer too.

## Class reference

### Layout
| Class | What |
|---|---|
| `th-page` | Centred frame at `--page-width` (1160px), `--space-gutter-wide` (24px) gutters, `--space-gutter` (16px) under 640px. Matches the site header. |
| `th-reader` | Same, at `--reader-width` (740px): the measure for long text. |
| `th-stack` | Vertical flex with gap. |
| `th-cluster` | Wrapping row, centred vertically. `th-cluster--between` pushes ends apart. |
| `th-grid` | Auto-fill columns, min `--th-grid-min` (15rem), one column on phones. |
| `--xs` `--sm` `--lg` `--xl` | Gap modifiers on all three: 8 · 12 · (16) · 24 · 40px. Or set `--th-gap`. |
| `th-header` | Sticky site header bar; put `th-page` on its inner element so the logo sits on the content edge. |
| `th-footer` | Footer band on `--paper-shade` with a rule above; `th-page` inside. |
| `th-page-header` | Top of a page (no side padding): `__row` holds the title block and `__actions`, which wrap under it on a phone. |
| `th-space` | Inline row of controls, 12px apart. `th-space--compact` joins them (shared borders, outer corners only). |
| `th-masonry` | Card wall: as many columns as fit `--th-masonry-min` (15rem), cards never split. |

### Text
| Class | What |
|---|---|
| `th-prose` | Long-form: `--t-reading`, 1.65 line height, spaced children, headings with room for stacked Vietnamese marks, always-underlined links, lists, blockquote (pollen bar), code/pre/kbd, mark, tables, figure + figcaption, hr, dl, details. |
| `th-lead` | Lead paragraph (`--t-lead`, ink). |
| `th-muted` | Small secondary text (dates, sources). |
| `th-sr-only` | Visible to screen readers only. |
| `th-table`, `th-table-wrap` | The prose table outside prose; a wrapper that scrolls a wide table inside its column. |
| `th-table--data`, `th-table--sticky`, `th-num`, `th-table__summary` | The Table component's look for a read-only table: frame, shaded header, `row` height and hover; a header (and `<tfoot>`) fixed inside a `.th-table-wrap` with a max height; a numeric cell (end, mono — Be Vietnam Pro has no tabular figures); the totals row. |
| `th-kbd`, `th-code`, `th-mark` | A keycap, an inline code chip, a highlight (warning-soft behind ink) outside prose. |
| `th-clamp` | Cut a block after `--th-clamp` lines (default 2) with an ellipsis. |
| `th-divider` | A hairline: on an `<hr>` or empty element one line; with text inside, a line each side of it. `--dashed`; `--vertical` between items in a row. |
| `th-watermark` | With `data-watermark="Bản xem thử"`: a large diagonal mark fixed to the viewport, so print repeats it on every page. Say the text once in the page for screen readers. |

### Components
| Component | Classes |
|---|---|
| Button | `th-btn` + `--primary` `--secondary` `--ghost` `--danger` · `--sm` `--lg` · `--expand` · `--loading` (or `aria-busy="true"`). `disabled` / `aria-disabled="true"`. Works on `<a>`. sm keeps a 44px hit area. |
| IconButton | `th-icon-btn` (ghost) + `--secondary` `--primary` `--ghost` · `--sm`. Always give it `aria-label`. |
| TextLink | `th-link` + `--ink` · `--external` (adds an arrow; also set `target`/`rel`). |
| Field | `th-field` wrapping `th-label`, a control, `th-hint` or `th-error`. Controls: `th-input`, `th-textarea`, `th-select`; prefix/suffix with `th-input-group` + `th-input-group__affix`. Error = `aria-invalid="true"` on the control. |
| Field sizes and variants (#31) | On `th-input` / `th-textarea` / `th-input-group`: `th-input--sm` `--lg` · `th-input--filled` `--borderless` (only where the layout already marks the field). Addons: `th-addon-group` of `th-addon` + control (only the outer corners round). `th-counter` under the field ("12/100"). |
| Range · Rating · Swatch (#31) | `th-range` on a native `<input type="range">`. `th-rating` with `style="--value: 3.5"` (`--max` 5): read-only stars; put the value in `aria-label`. `th-swatch` with `style="--swatch: …"`: a colour dot. |
| Checkbox / Radio | `<label class="th-checkbox"><input type="checkbox"><span>Label <span class="th-hint">…</span></span></label>`; `th-radio` likewise. `th-radio-group` (a `<fieldset>`), `th-radio-group--cards` for tiles. |
| Switch | `<label class="th-switch"><span>Label</span><input type="checkbox" role="switch"></label>` |
| SegmentedControl | `th-segmented` (`role="radiogroup"`) of `<label><input type="radio"><span>…</span></label>` · `--sm` · `--expand`. |
| Tabs | `th-tabs` (`role="tablist"`) of `th-tab` (`aria-selected` or `aria-current="page"`), `th-tab-panel`; `th-tabs--pill`. Switching panels needs a few lines of script (see the demo). |
| Badge | `th-badge` + `--accent` `--success` `--warning` `--danger` (neutral by default) · `--solid`. |
| Card | `th-card` + `--lg` · `--shade` · `--interactive` (whole card is a link/button); `th-card__title`. |
| ListRow | `th-list` of `th-row` (+ `--chevron`) with `th-row__leading`, `th-row__body`, `th-row__title`, `th-row__subtitle`, `th-row__trailing`. |
| Banner | `th-banner` + `--info` (default) `--success` `--warning` `--danger`; `th-banner__icon`, `th-banner__body`, `th-banner__title`, `th-banner__actions`. Doubles as a callout in posts. |
| Dialog | `<dialog class="th-dialog">` opened with `showModal()`; `th-dialog__title`, `th-dialog__body`, `th-dialog__actions`, `th-dialog__close`. |
| Spinner | `th-spinner` (`--sm`), currentColor. Add `role="status"` and `aria-label`. |
| Skeleton | `th-skeleton` + `--line` `--block` `--circle`. |
| EmptyState | `th-empty` (+ `--danger`) with `th-empty__icon`, `th-empty__title`, `th-empty__body`, `th-empty__action`. |
| Breadcrumb | `<nav aria-label="Đường dẫn"><ol class="th-breadcrumb">` of `<li><a>`, the last `<li aria-current="page">`; chevrons are drawn. |
| Pagination | `<nav aria-label="Phân trang" class="th-pagination">` of `<a aria-label="Trang 2">2</a>`; the current one `aria-current="page"`; `…` as a `<span aria-hidden="true">`. |
| Steps | `<ol class="th-steps">` of `th-step` (+ `--finish` `--process` `--error`; wait by default) with `th-step__marker`, `th-step__title`, `th-step__desc`; `th-steps--vertical` (always vertical below 640px). Mark the current one `aria-current="step"`. |
| Table of contents | `<nav aria-label="Mục lục"><ul class="th-toc">`, nested `th-toc` for sub-sections; mark the current link `aria-current`. No scroll spy without script. |
| Back to top | `<a class="th-fab" href="#top" aria-label="Lên đầu trang"><svg/></a>`: a round button fixed at the bottom-end corner, above the safe area. |
| Tooltip (#34) | `<span class="th-tooltip">` around the trigger and a `<span class="th-tooltip__tip" role="tooltip">` after it; shows above on hover and keyboard focus. The trigger must already carry the same words (its text or `aria-label`). |
| Carousel (#34) | `<section class="th-carousel" aria-roledescription="Trình chiếu" aria-label="…">` of `th-carousel__slide` (`role="group"`, `aria-label="1 trên 3"`): swiped with scroll snapping; set `aspect-ratio` on the section. No autoplay or dots without script. |
| Image (#34) | `<figure class="th-image"><img … style="aspect-ratio: 4 / 3"><figcaption>`: rounded, the paper-shade ground holds the space until the picture arrives. |

Focus: every focusable element gets the focus ring from the `focus` tokens on
`:focus-visible` — a 2px ink ring against the control (the outline, 3:1 or
more on every surface) and the 3px pollen halo outside it (a box-shadow; rows
and tabs draw it inside their edge). Buttons and links show it for keyboard
focus only; text fields show it on any focus, as browsers match
`:focus-visible` on a text input however it was focused, and also turn their
border accent. A rule of yours that sets `box-shadow` on a focusable element
replaces the halo — add `var(--focus-shadow)` to your list to keep it.

## Develop

```bash
pnpm --filter @thichhoc-org/css build    # src/ + tokens → dist/ (commit dist/)
pnpm --filter @thichhoc-org/css check    # fails if dist/ is stale or over budget
pnpm --filter @thichhoc-org/css test
```

- `src/*.css` is hand-written and holds **no design values**: colours, sizes,
  type and durations all come from the token variables (`calc()` on
  `--space-unit` for spacing). Only 1–3px stroke widths are literal. The tests
  enforce it, check that every `var(--x)` exists, and check the colour pairs
  the components put text on for AA in both schemes.
- Breakpoints cannot be CSS variables, so `src/` writes
  `@media (width < --bp-sm)` and the build substitutes the value from
  `tokens.json`.
- A new file in `src/` must be added to `SOURCES` in `scripts/build.mjs` (it goes to `thichhoc-extra` unless listed in `CORE`)
  (with its layer); a new class must appear in `demo/index.html` (tested).
- `dist/` is generated. Never edit it by hand.
