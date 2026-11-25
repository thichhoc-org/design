# Tabs

Tabs switch between panels of one page. React `Tabs` (Base UI `Tabs`) ↔ Flutter `ThTabs`. Stretch for v0.1.

## Anatomy

A tab list (scrolls sideways when it overflows) and, when items carry
`content`, the panel of the selected tab under it.

- `underline`: tabs `control-md` tall on a `rule` hairline; the selected tab is
  `accent` with a 2-high `accent` bar.
- `pill`: tabs `control-sm` tall; the selected tab is an `accent-soft` pill
  with `accent` text.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ value, label, content?, disabled? }[]` | — | Omit `content` to render your own panel from `onValueChange`. |
| `variant` | `underline` · `pill` | `underline` | |
| `value` / `defaultValue` | string | first item | |
| `onValueChange` | `(value) => void` | — | |
| `label` | string | — | Accessible name of the tab list. |
| `className` | string | — | Layout only. |

## States

selected (as above), unselected `ink-soft` (hover `ink`), disabled 45 %,
focus: the shared focus ring, keyboard only (drawn inside the tab — ink on the edge, pollen inside — so the list can scroll).

## Accessibility

- `tablist` / `tab` / `tabpanel` with `aria-selected` and `aria-controls`.
- Arrow keys move focus along the list, Enter / Space select (manual
  activation), Home / End jump. The panel is focusable.

## Tokens used

`accent`, `accent-soft`, `ink`, `ink-soft`, `rule`, `focus`; `control-md`,
`control-sm`; `text-label`; `radius-pill`; `duration-fast`, `ease-standard`.
