# Grid

A 12-column grid. React `Grid` + `GridItem` (`packages/ui/src/grid.tsx`) ↔
Flutter `ThGrid` + `ThGridItem`. Contract row: [README](README.md#layout-25).
For static pages the auto-fill `.th-grid` covers most needs.

## Props

`Grid`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `gutter` | `page` · `gutter` · `none` | `page` | `page`: the page gutter — `gutter` (16) on phones, `gutter-wide` (24) from `sm` — so a column gap equals the page edge. `gutter`: always 16. |
| `render` | element | — | Web only (`<ul />`). |

`GridItem` / `ThGridItem`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `span` | number, or per breakpoint | 12 | React `{ base: 12, md: 6, lg: 4 }`; Flutter `ThGridSpan(base: 12, md: 6, lg: 4)`. Mobile first: each value applies from its breakpoint up and inherits the one below. Clamped to 1–12. |

## Behaviour

- Breakpoints are the tokens (`sm` 640, `md` 768, `lg` 1024, `xl` 1280),
  measured against the **window** on both platforms (CSS media queries;
  Flutter `MediaQuery` width, `ThScreen.of`).
- Items fill rows in order; an item that does not fit the rest of a row starts
  the next. Items of a row share its height (CSS grid's stretch).
- Columns are `minmax(0, 1fr)`: content never widens a column, so a grid never
  scrolls sideways — content that cannot shrink must use a larger span on
  phones (default 12).
- Web: each item sets `--th-span[-bp]` variables for every breakpoint and
  static `col-span-(--th-span-*)` classes pick them up.
- Flutter rows use `IntrinsicHeight`: an item whose content is a
  `LayoutBuilder` (a nested ThGrid, ThMasonry) cannot be measured that way —
  give it a fixed height or put it outside the grid.

## Accessibility

No semantics of its own; reading order is the children's order on every
breakpoint (no reordering).

## Tokens used

`space.gutter`, `space.gutter-wide`, `breakpoint.*`.
