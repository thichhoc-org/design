# Divider

A hairline between groups of content. React `Divider`
(`packages/ui/src/divider.tsx`) ↔ Flutter `ThDivider`. Contract row:
[README](README.md#foundations-28).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `orientation` (Flutter `axis`) | `horizontal` · `vertical` | horizontal | Vertical separates items in a row and takes the row's height (Flutter: give the row a bounded height). |
| `dashed` | boolean | false | A softer break, or a cut line on an exam sheet. |
| `children` (Flutter `label`) | text | — | Text on a horizontal line ("hoặc", "Phần tự luận"). |
| `labelAlign` | `start` · `center` · `end` | `center` | A short 16 line on the near side. |

## Look

1 wide `rule` line; 4 units of margin above and below a horizontal divider,
2 units each side of a vertical one. Label: `small`, `ink-faint`, 3 units
from each line.

## Accessibility

`role="separator"` (`aria-orientation="vertical"` when vertical). A
separator's children are presentational, so a string label is also its
`aria-label`. Flutter has no separator role; the label is read as text.

## `@thichhoc-org/css`

`th-divider` (an `<hr>`, or an element with text inside), `th-divider--dashed`,
`th-divider--vertical`.

## Tokens used

`rule`, `ink-faint`, `text.small`, `space.unit`.
