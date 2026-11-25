# Typography

`Heading`, `Text` and `Paragraph`: the type scale as components, with the
text features apps keep rebuilding. React (`packages/ui/src/typography.tsx`)
↔ Flutter `ThHeading`, `ThTextRun`, `ThParagraph`. Contract rows:
[README](README.md#foundations-28).

## Heading

| Prop | Type | Default | Notes |
|---|---|---|---|
| `level` | 1–6 | 2 | The outline level (`<h1>`… / `Semantics(header)`). |
| `size` | `display` · `h1` · `h2` · `h3` · `title` | from level | 1→h1, 2→h2, 3→h3, 4–6→title. Set it when the look differs from the level. |
| `maxLines` (Flutter) | int | — | Ellipsis after n lines. |

`display`–`h3` are the display face; `title` the body face. Colour `ink`,
`text-wrap: balance` on the web.

## Text (Flutter `ThTextRun`)

Inline text. `ThText` is the generated type scale in Dart, hence
`ThTextRun`; inside a paragraph, place runs with `run.span(context)` in
`ThParagraph.rich([...])`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | `lead` · `body` · `reading` · `label` · `small` · `caption` | inherit | |
| `tone` | `normal` · `muted` · `accent` · `success` · `warning` · `danger` | `normal` | `normal` inherits the colour; `muted` = ink-faint. All AA on every surface. |
| `strong` | boolean | false | Semibold (600); in `normal` tone also `ink`. |
| `mark` | boolean | false | `<mark>`: `warning-soft` behind `ink`. |
| `code` | boolean | false | `<code>`: mono at 0.9 em on `paper-shade`, radius `sm`. |
| `kbd` | boolean | false | `<kbd>`: mono keycap, `paper-card`, `rule-strong` border 1 (2 at the bottom). |
| `ellipsis` | boolean | false | One line; web adds the full text as `title`. |
| `copyable` | boolean · `{ text, onCopy }` (Flutter `copyable`, `copyText`, `onCopy`) | false | A copy button after the text. |

## Paragraph

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | as Text | `body` | `reading` in a long-form column, `lead` under a page title. |
| `tone` | as Text | `normal` | `normal` = ink-soft (running text). |
| `strong` | boolean | false | |
| `maxLines` | number | — | Line clamp with an ellipsis. |
| `expandable` | boolean | false | With `maxLines`: a "Xem thêm" / "Thu gọn" toggle (accent label), shown **only when the text is actually cut** (measured; re-measured on resize). |
| `copyable` | as Text | false | |

## States

- **copied**: the copy glyph turns into a tick in `success`, and its name
  into "Đã sao chép", for as long as a plain toast (4 s). The web also says
  it through a polite live region. A failed clipboard write changes nothing.
- **clamped / expanded**: `aria-expanded` + `aria-controls` on the toggle
  (Flutter: the toggle's label names the state).

## Accessibility

Copy button: a real button named by the locale's "Sao chép", 44 hit area
(web: `hitPad`; Flutter: `ThIconButton` sm). Expand toggle: a button with a
44 tall target. The built-in labels come from the locale (theme-provider.md).

## `@thichhoc-org/css`

`th-kbd`, `th-code`, `th-mark`, `th-clamp` (with `--th-clamp`).

## Tokens used

The `text.*` scale, `font.mono`; `ink`, `ink-soft`, `ink-faint`, status
colours, `warning-soft`, `paper-shade`, `paper-card`, `rule-strong`;
`radius-sm`; `hit`.
