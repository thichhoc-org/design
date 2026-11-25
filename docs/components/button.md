# Button

The action button. React `Button` (`packages/ui/src/button.tsx`) ↔ Flutter `ThButton`.
Contract row: [README](README.md#v01-core-set).

## Anatomy

```
┌──────────────────────────────┐
│ [leading]  Label  [trailing] │   height = control-sm / control-md / control-lg
└──────────────────────────────┘
```

Leading and trailing icons are optional. The label truncates on one line; the
button never wraps.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | node | — | The label. A verb: "Lưu", "Bắt đầu học". |
| `variant` | `primary` · `secondary` · `ghost` · `danger` | `primary` | One `primary` per screen. |
| `size` | `sm` · `md` · `lg` | `md` | `sm` pads its hit area to 44. |
| `leading` / `trailing` | node | — | Icons, sized to `icon` (`icon-sm` for `sm`). |
| `expand` | boolean | `false` | Full width of the container. |
| `loading` | boolean | `false` | Spinner over the content; width, name and focus stay. |
| `disabled` | boolean | `false` | |
| `href` | string | — | Web only: renders `<a>` with the button look. |
| `render` | element | — | Web only: swap the link element, e.g. `render={<Link href="/" />}` for next/link. |
| `type` | `button` · `submit` · `reset` | `button` | |
| `className` | string | — | Layout only (margin, grid placement). |

Any other `<button>` attribute (`onClick`, `form`, `aria-*`) passes through.
`buttonClass({ variant, size, expand })` returns the class string for an
element another primitive renders (a `DialogClose`, a router link).

## Variants

| Variant | Surface | Text | Hover / pressed |
|---|---|---|---|
| primary | `accent` | `on-accent` | `accent-strong` |
| secondary | `paper-card`, border `rule-strong` | `ink` | `paper-shade` |
| ghost | transparent | `accent` | `accent-soft` |
| danger | `danger` | `on-accent` | `danger` at 90 / 85 % |

## Sizes

| Size | Height | Padding | Type | Radius | Icon |
|---|---|---|---|---|---|
| sm | `control-sm` (36), hit area 44 | 3 units | `label` | `md` | `icon-sm` |
| md | `control-md` (44) | `inset` (16) | `label` | `md` | `icon` |
| lg | `control-lg` (52) | 6 units | `body` semibold | `lg` | `icon` |

Compact density (`ThemeProvider density="compact"`, theme-provider.md) draws
sm 32, md 36 (inset 12) and lg 44; the hit area of every size stays 44.

## States

- **hover / pressed**: background steps as in the table; `duration-fast`, `ease-standard`.
- **focus**: keyboard only (`:focus-visible`), the shared focus ring (README): 2 wide `ink` against the box, 3 wide `pollen` halo outside it (as `@thichhoc-org/css`).
- **disabled**: 45 % opacity, `not-allowed` cursor, not focusable, ignores presses.
- **loading**: the content is kept but transparent (so the width and the accessible
  name do not change) and a `Spinner` sits on top. The button stays focusable
  (`aria-disabled`, `aria-busy="true"`) and ignores presses. Links ignore `loading`.

Inside a compact `Space` / `ThSpaceGroup` the button squares the corners it shares with its neighbours.

## Accessibility

- Native `<button type="button">` (Base UI `Button`), Enter and Space press it.
- Loading keeps focus where it was, so a keyboard user is not thrown back to the top.
- Icon-only actions use `IconButton`, which requires a label.
- A link (`href`) is announced as a link: use it for navigation, not for actions.

## Tokens used

`accent`, `accent-strong`, `accent-soft`, `on-accent`, `paper-card`,
`paper-shade`, `ink`, `rule-strong`, `danger`, `focus`; `control-sm`, `control-md`,
`control-lg`, `icon`, `icon-sm`; `text-label`, `text-body`; `radius-md`,
`radius-lg`; `duration-fast`, `ease-standard`.
