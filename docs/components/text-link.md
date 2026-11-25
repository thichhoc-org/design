# TextLink

An inline link that takes the size of the text around it. React `TextLink` ↔ Flutter `ThTextLink`.

## Anatomy

The link text, semibold, plus an external-link glyph (`0.875em`) when
`external`. It is inline, so a long link wraps with the sentence.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | node | — | The link text. |
| `href` | string | — | |
| `tone` | `accent` · `ink` | `accent` | `ink` where accent would compete (footers, legal lines). |
| `external` | boolean | `false` | New tab (`target="_blank"`, `rel="noopener noreferrer"`), glyph, and "(mở trong tab mới)" for screen readers. |
| `render` | element | — | Web only: swap the element, e.g. next/link. |
| `className` | string | — | Layout only. |

Other `<a>` attributes pass through.

## States

- **hover**: underline (offset 4, thickness from the font).
- **focus**: keyboard only, the shared focus ring (2 wide `ink`, 3 wide `pollen` halo), radius `sm`.
- **visited** (web): `accent` links turn `accent-strong`.

## Accessibility

- Weight, not colour alone, sets the link apart from body text (WCAG 1.4.1).
- `accent` on `paper`, `paper-card` and `paper-shade` is in `contrast.pairs` (4.5:1).
- An external link announces that it opens a new tab.

## Tokens used

`accent`, `accent-strong`, `ink`, `focus`; `radius-sm`; `duration-fast`, `ease-standard`.
