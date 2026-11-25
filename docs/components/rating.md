# Rating

Stars for a score: input (rate a lesson) or display (a course's average).
React `Rating` ↔ Flutter `ThRating`.

## Anatomy

```
Đánh giá bài học                      text-label (hideLabel to drop it)
★ ★ ★ ⯪ ☆   Khá                       stars + optional label of the current value, text-small ink-soft
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible above the stars and the accessible name. |
| `hideLabel` | boolean | `false` | |
| `value` / `defaultValue` | number | `0` | 0 = not rated. |
| `onValueChange` | `(value: number) => void` | — | |
| `max` | number | `5` | Number of stars. |
| `allowHalf` | boolean | `false` | Half steps: the left half of a star (right half in RTL) picks `n − 0.5`. |
| `labels` | string[] | — | One word per whole star ("Tệ", "Tạm", "Được", "Tốt", "Tuyệt"), shown after the stars for the hovered or current value and announced with it. |
| `size` | `sm` · `md` · `lg` | `md` | Star `icon` (20) · `icon-lg` (24) · 32 (8 units). |
| `readOnly` | boolean | `false` | Display only: no focus, no hover. |
| `disabled` | boolean | `false` | 45 %. |
| `hint`, `error`, `name` | | | As TextField (`name` submits the value in a hidden input). |

Flutter: `ThRating(label:, value:, onChanged:, max:, allowHalf:, labels:,
size: ThFieldSize, readOnly:, hideLabel:, hint:, error:)`; `onChanged` null
and not read-only → disabled.

## States

| State | Star |
|---|---|
| empty | outline `rule-strong` |
| filled | `pollen` fill, outline `warning` (the outline carries the 3:1; pollen alone is decoration) |
| half | left half filled |
| hover (pointer) | preview of the value under the pointer, the label follows |
| focus | the shared focus ring around the row of stars, keyboard only |
| read-only | as filled / empty, no hover |
| disabled | 45 % |

Tapping the current value again clears it to 0 (not when read-only).

## Accessibility

- Input: one `role="slider"` named by the label, `aria-valuemin` 0,
  `aria-valuemax` `max`, `aria-valuetext` strings `ratingValue`
  ("3,5 trên 5 sao") plus the label word. ← / → (and ↑ / ↓) step by 1 or 0.5,
  Home = 0, End = `max`. Flutter: an adjustable semantics node with
  increase / decrease.
- Read-only: `role="img"` with the same text. The stars are decoration.
- Each star is at least 32 wide and the row is 44 tall, so a finger lands on
  the intended star.

## Tokens used

`pollen`, `warning`, `rule-strong`, `ink-soft`, `focus`; `icon`, `icon-lg`,
`hit`, `space-unit`; `text-label`, `text-small`; `duration-fast`.
