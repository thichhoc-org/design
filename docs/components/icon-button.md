# IconButton

A round button that shows only an icon. React `IconButton` ↔ Flutter `ThIconButton`.

## Anatomy

A circle (`radius-pill`) holding one glyph. No visible text, so `label` is required.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `icon` | node | — | The glyph (a lucide icon). Sized by the button. |
| `label` | string | — | **Required.** Accessible name: "Đóng", "Quay lại". |
| `variant` | `ghost` · `secondary` · `primary` | `ghost` | |
| `size` | `sm` · `md` | `md` | |
| `loading` | boolean | `false` | Spinner replaces the icon; keeps focus, ignores presses. |
| `disabled` | boolean | `false` | |
| `className` | string | — | Layout only. |

Other `<button>` attributes pass through. `iconButtonClass({ variant, size })`
returns the class string (used by Dialog and Sheet close buttons).

## Variants and sizes

| Variant | Surface | Glyph | Hover |
|---|---|---|---|
| ghost | transparent | `ink-soft` | `paper-shade`, glyph `ink` |
| secondary | `paper-card`, border `rule-strong` | `ink` | `paper-shade` |
| primary | `accent` | `on-accent` | `accent-strong` |

| Size | Box | Glyph | Hit area |
|---|---|---|---|
| sm | `control-sm` (36) | `icon-sm` | padded to 44 |
| md | `control-md` (44) | `icon` | 44 |

## States

Same as [Button](button.md): hover, pressed, the shared focus ring (keyboard only), disabled (45 %),
loading (busy, focusable, ignores presses).

## Accessibility

- `aria-label` = `label`. The glyph is `aria-hidden`.
- On the web there is no tooltip; Flutter also exposes `label` as a tooltip and
  through `Semantics`.

## Tokens used

`ink`, `ink-soft`, `paper-card`, `paper-shade`, `rule-strong`, `accent`,
`accent-strong`, `on-accent`, `focus`; `control-sm`, `control-md`, `icon`, `icon-sm`;
`radius-pill`; `duration-fast`, `ease-standard`.
