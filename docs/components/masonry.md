# Masonry

A card wall: cards of different heights in balanced columns (courses, a
gallery). React `Masonry` (`packages/ui/src/masonry.tsx`) ↔ Flutter
`ThMasonry`. Contract row: [README](README.md#layout-25). Static pages:
`.th-masonry` (set `--th-masonry-min`).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | cards | — | Each is kept whole, never split across columns. |
| `minColumnWidth` | number (px) | 240 (60 space units) | As many columns as fit; one on a phone. |
| `maxColumns` | number | — | Cap on the column count. |
| `gap` | Gap | `md` | Between columns and between cards. |

## Behaviour

Column count = `max(1, floor((width + gap) / (minColumnWidth + gap)))`, capped
by `maxColumns` — CSS `column-width` on the web, the same formula on Flutter
(of the widget's own width).

Placement is CSS multi-column: cards flow down the first column and on to the
next, and the columns are balanced (the shortest column height that keeps the
order). Flutter's render object computes the same balance. There is no
script on the web, so it renders on the server without a jump.

## Accessibility

Reading and focus order are the children's order — down the first column, then
the next — which is also the visual order.

## Tokens used

`space.unit`.
