# Badge

A short status label. React `Badge` ↔ Flutter `ThBadge`. Not interactive.

## Anatomy

Optional icon (1.1 em) + text in `caption` type, padding 2 × 0.5 units,
radius `sm`, one line (truncates).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | node | — | One or two words: "Mới", "Đã nộp". |
| `tone` | `neutral` · `accent` · `success` · `warning` · `danger` | `neutral` | |
| `emphasis` | `soft` · `solid` | `soft` | `solid` for counts and states that must stand out. |
| `icon` | node | — | |
| `className` | string | — | Layout only. |

## Colours

| Tone | soft (background / text) | solid (background / text) |
|---|---|---|
| neutral | `paper-shade` / `ink-soft` | `ink` / `paper` |
| accent | `accent-soft` / `accent` | `accent` / `on-accent` |
| success | `success-soft` / `success` | `success` / `on-accent` |
| warning | `warning-soft` / `warning` | `warning` / `on-accent` |
| danger | `danger-soft` / `danger` | `danger` / `on-accent` |

Every pair is in `contrast.pairs` (4.5:1, light and dark). The `on-accent`
on success / warning / danger pairs were added with this component.

## Accessibility

Plain text in a `<span>`; colour is never the only signal — the word says the
status. A badge that only shows a number should sit next to a label that says
what is counted.

## Tokens used

The colours above; `text-caption`; `radius-sm`; `space-unit`.
