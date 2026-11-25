# Card

A surface that groups related content. React `Card` ↔ Flutter `ThCard`.

## Anatomy

A box with radius `lg` and a 1-wide border, holding any content.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | node | — | |
| `padding` | `md` · `lg` | `md` | 4 / 6 units. |
| `tone` | `card` · `shade` | `card` | |
| `interactive` | boolean | `false` | The whole card is one `<button>` (pass `onClick`). |
| `href` | string | — | The whole card is one `<a>` (implies interactive). |
| `render` | element | — | Web only: swap the element (next/link). |
| `className` | string | — | Layout only. |

Other `<div>` attributes pass through.

## Tones

| Tone | Surface | Border | Shadow |
|---|---|---|---|
| card | `paper-card` | `rule` | `elev-1` (none in dark — the border carries it) |
| shade | `paper-shade` | transparent | — |

## States (interactive only)

hover: border `rule-strong`, `elev-2` (shade: `accent-soft` fill) · pressed:
`elev-1` · focus: the shared focus ring (ink + pollen halo; in `@thichhoc/css` it replaces the elevation while focused).

## Accessibility

- An interactive card is a single control: its text content is its name. Do
  not nest buttons or links inside it.
- Use `href` for navigation (announced as a link), `interactive` + `onClick`
  for an action.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `accent-soft`, `ink`,
`focus`; `radius-lg`; `elev-1`, `elev-2`; `space-unit`; `duration-fast`,
`ease-standard`.
