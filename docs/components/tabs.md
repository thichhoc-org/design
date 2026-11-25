# Tabs

Tabs switch between panels of one page. React `Tabs` (Base UI `Tabs`) ↔ Flutter `ThTabs`. Extended in Navigation (#30): `card`, closable / addable tabs, scroll buttons, `panelMount`; every v0.1 call works unchanged.

## Anatomy

A tab list and, when items carry `content`, the panel of the selected tab
under it. The list scrolls sideways when it overflows: the selected tab is
scrolled into view, and pointer users get a chevron button at each end that
still has tabs beyond it (hidden from screen readers and the tab order — the
arrow keys already move along the list).

- `underline`: tabs `control-md` tall on a `rule` hairline; the selected tab is
  `accent` with a 2-high `accent` bar.
- `pill`: tabs `control-sm` tall; the selected tab is an `accent-soft` pill
  with `accent` text.
- `card`: tabs `control-md` tall on `paper-shade` with a `rule` border and
  `radius-md` top corners, 4 apart; the selected tab is `paper-card` with
  `ink` text and no bottom border, so it opens into the panel (`paper-card`,
  `rule` border, `radius-md` lower corners, 16 padding).
- Close button: an `icon-sm` cross after the label (`ink-faint`, hover `ink`
  on `paper-shade`), 8 from it; its hit area is padded to 44.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ value, label, content?, disabled?, closable? }[]` | — | Omit `content` to render your own panel from `onValueChange`. Flutter `ThTabItem(value, label, content:, enabled:, closable:)`. |
| `variant` | `underline` · `pill` · `card` | `underline` | `card`: bordered tabs joined to a bordered panel, for editor-like sets of documents. |
| `onClose(value)` | callback | — | Flutter `onClose`. Shows a close button on `closable` tabs; Delete / Backspace on a focused closable tab closes it too. The caller removes the item and picks the next value. |
| `onAdd()` | callback | — | Shows a "+" button after the last tab (name: strings `addTab`, "Thêm thẻ"; `addLabel` overrides). |
| `panelMount` | `selected` · `visited` · `all` | `selected` | Which panels are mounted: only the selected one (leaving a tab drops its state), each one from its first visit on (lazy, keeps state), or all from the start. |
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
- A close button is a separate button named "Đóng <label>" (strings
  `closeTab`), out of the tab order (`tabindex=-1`); keyboard users press
  Delete on the tab (`aria-keyshortcuts="Delete"`). Flutter: a close action
  on the tab's semantics node (`onDismiss`) plus the same key.

## Tokens used

`accent`, `accent-soft`, `ink`, `ink-soft`, `rule`, `focus`; `control-md`,
`control-sm`; `text-label`; `radius-pill`; `duration-fast`, `ease-standard`;
`card`: `paper-card`, `paper-shade`, `radius-md`; close: `ink-faint`, `icon-sm`,
`hit`.
