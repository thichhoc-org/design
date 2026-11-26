# Watermark

Repeats a short text diagonally over content: "Bản xem thử" on exam
previews and printed drafts. React `Watermark`
(`packages/ui/src/watermark.tsx`) ↔ Flutter `ThWatermark`. Contract row:
[README](README.md#foundations-28).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `text` | string | locale's `preview` ("Bản xem thử") | Keep it short: two or three words. |
| `children` (Flutter `child`) | node | — | The content under the mark. |
| `fixed` | boolean | false | Web: cover the viewport (`position: fixed`), so a printed page or PDF carries it on every sheet. |

## Look

The text in the display face at the `h3` step, colour `rule` (faint in both
schemes, so the content stays readable), tiled at −30° with one line of air
each way. Drawn above the content; it takes no pointer events, so the
content stays usable. Web draws an SVG pattern (prints with
`print-color-adjust: exact`); Flutter paints it with a `CustomPainter`.

## Accessibility

The tiles are hidden from assistive technology; the text is said once,
before the content (web: a visually hidden span; Flutter: the container's
semantics label).

## `@thichhoc-org/css`

`<body class="th-watermark" data-watermark="Bản xem thử">`: one large
diagonal mark fixed to the viewport, repeated on every printed page.

## Tokens used

`text.h3`, `font.display`, `rule`.
