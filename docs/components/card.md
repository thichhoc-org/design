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
`elev-1` · focus: the shared focus ring (ink + pollen halo; in `@thichhoc-org/css` it replaces the elevation while focused).

## Accessibility

- An interactive card is a single control: its text content is its name. Do
  not nest buttons or links inside it.
- Use `href` for navigation (announced as a link), `interactive` + `onClick`
  for an action.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `accent-soft`, `ink`,
`focus`; `radius-lg`; `elev-1`, `elev-2`; `space-unit`; `duration-fast`,
`ease-standard`.

## Sections (#34)

Optional parts, all backward compatible: a card given none of them renders
exactly as above.

```
┌──────────────────────────────┐
│ cover (edge to edge)         │   image or media, top corners rounded
├──────────────────────────────┤
│ Title                [extra] │   header: title type ink, extra at the end
│ ─tabs─────────────────────── │   a Tabs element, under the header
│ body (children / child)      │   or 3 skeleton lines while loading
├──────────────────────────────┤
│               [act] [act]    │   actions: rule above, end-aligned, gap 2
└──────────────────────────────┘
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node / String | — | A heading (web `headingLevel`, default 3). |
| `extra` | node / Widget | — | Header end slot: a TextLink, an IconButton, a Badge. |
| `cover` | node / Widget | — | Media above everything, no padding, clipped to the card's top corners. |
| `tabs` | element / Widget | — | A `Tabs` (web: with panels, the card's body follows them) / a `ThTabs` bar (Flutter: `child` is the current section). |
| `actions` | node / `List<Widget>` | — | Footer: a `rule` line above, actions end-aligned, 2 units apart, 3 units of vertical padding. |
| `loading` | boolean | `false` | The body becomes three skeleton lines and is marked busy (web `aria-busy`). |
| `headingLevel` | 2 · 3 · 4 | 3 | Web only. |

When any section is present the card's own padding moves onto its sections
(header, tabs, body and actions each take the `padding` inset; the cover
takes none). An interactive card may have a `cover` and a `title`, never
`actions` or `tabs` — they would be controls inside a control.
