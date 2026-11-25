# CountBadge

A number or a dot pinned to the corner of an icon, an avatar or a button:
unread messages, new items. React `CountBadge` ↔ Flutter `ThCountBadge`. For a
status word use [Badge](badge.md); for a keyword the user can remove or pick
use [Tag](tag.md).

## Anatomy

```
  ┌────┐╭──╮
  │ 🔔 ││12│      count pill centred on the anchor's top-end corner
  └────┘╰──╯
  ┌────┐•         dot (no number)
```

- **Count**: a pill `icon` tall (20), at least `icon` wide, 1 unit of side
  padding — the nav items' bubble (NavMenu, BottomNav) — in `caption` type
  with tabular figures and the solid tone colours of Badge. Above `max` it shows `max+` ("99+").
- **Dot**: a 2.5-unit (10) circle.
- Both carry a 2-wide `paper` ring (`Th.borderStrong`) so they stand off the
  anchor in both schemes.
- **Placement**: with an anchor (`children` / `child`) the indicator is
  centred on the anchor's top-end corner (`overlap: rect`); `overlap: circle`
  pulls it in by 14.6 % of the anchor's size, onto a round anchor's outline
  (avatars). Without an anchor it sits inline, in the text flow.
- It is hidden when `count` is 0 (unless `showZero`) or missing (unless
  `dot`).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `count` | number | — | |
| `max` | number | `99` | Above it the pill shows `{max}+`. |
| `dot` | boolean | `false` | A dot instead of the number. |
| `showZero` | boolean | `false` | Keep a `0` pill. |
| `tone` | `danger` · `accent` · `neutral` | `danger` | Solid colours: `danger` / `on-accent`, `accent` / `on-accent`, `ink` / `paper`. |
| `overlap` | `rect` · `circle` | `rect` | |
| `label` | string | strings `badgeCount` / `badgeDot` (shared with nav items) | What a screen reader hears: "3 tin nhắn chưa đọc". |
| `children` (Flutter `child`) | node | — | The anchor. |

## Accessibility

The drawn pill is hidden from assistive tech; `label` (default "{count} mới",
or "Có mục mới" for a dot — the nav items' strings) is read right after the anchor (web: a
visually hidden span after `children`; Flutter: merged into the anchor's
node as its value). Prefer a specific `label` — "3 thông báo mới" says what
is counted. Colour never carries the meaning: the number (or the label for a
dot) does.

## Tokens used

`danger`, `accent`, `ink`, `paper`, `on-accent`; `text-caption`;
`radius-pill`; `space-unit`.

## Static pages

```html
<span class="th-count-anchor"><svg …/><span class="th-count">12</span></span>
<span class="th-count-anchor"><svg …/><span class="th-count"></span></span>  <!-- empty = dot -->
```
