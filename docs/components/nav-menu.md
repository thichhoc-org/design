# NavMenu

A list of an app's or a section's destinations: vertical in a side panel,
horizontal in a header, or a collapsed icon rail. React `NavMenu`
(`packages/ui/src/nav-menu.tsx`) ↔ Flutter `ThNavMenu`. Contract row:
[README](README.md#navigation-30). AppShell's side nav is a NavMenu.

Action menus (a "⋯" button's commands) are [DropdownMenu](dropdown-menu.md);
NavMenu is for going somewhere.

## Anatomy

```
vertical                     collapsed rail     horizontal
┌──────────────────────┐     ┌────┐             Trang chủ   Lớp học ▾   Bài giảng
│ ⌂  Trang chủ         │     │ ⌂  │             ─────────
│ ▣  Lớp học        ▾  │     │ ▣• │                        ┌──────────┐
│      Lớp 9A          │     │ ◫  │                        │ Lớp 9A   │
│      Lớp 9B       3  │     └────┘                        │ Lớp 9B   │
│ ◫  Bài giảng         │                                   └──────────┘
└──────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `NavMenuItem[]` | — | See below. One level of sub-menus. |
| `orientation` (Flutter `axis`) | `vertical` · `horizontal` | `vertical` | |
| `collapsed` | boolean | `false` | Vertical only: icons only (`hit` square), labels kept for screen readers. |
| `label` | string | — | Web: with a label it renders its own `<nav aria-label>`; without, put it inside a landmark (AppShell does). Flutter: names the semantics container. |
| `className` | string | — | Layout only (web). |

`NavMenuItem` (Flutter `ThNavMenuItem`):

| Field | Type | Notes |
|---|---|---|
| `label` | string | Short; the visible text and the accessible name. |
| `icon` | node / `IconData` | Optional; required for a useful collapsed rail. |
| `href`, `render`, `onClick` | web | As AppShell's items: a link, a router link, or a button. Flutter: `onPressed`. |
| `current` | boolean | The page being shown: `aria-current="page"` / selected. |
| `disabled` | boolean | Web. Flutter: `onPressed: null` on a leaf. |
| `badge` | number | A count bubble (`99+` above 99); 0 shows nothing. |
| `dot` | boolean | A small dot instead of a count: "something new". |
| `children` | items | A sub-menu. The parent is then a toggle, not a link. |
| `defaultOpen` (Flutter `initiallyOpen`) | boolean | Vertical sub-menu starts open. It also starts open when a child is `current`. |

## Behaviour

- **Vertical, expanded:** a parent toggles its sub-menu inline (chevron turns
  180°); children are indented so their text lines up with the parent's label.
- **Horizontal** and **collapsed:** a parent opens its children as a
  [DropdownMenu](dropdown-menu.md)-style popup (below the item; to the end
  side of the rail). A parent whose child is `current` is drawn current.
- **Horizontal** scrolls sideways when the row does not fit (no wrapping).

## Look

Items `control-md` tall, `radius-md`, `text-label`; icon `icon` size, 12
apart from the label. Rest `ink-soft`, hover `paper-shade` + `ink`, current
`accent-soft` + `accent` (horizontal: `accent` text and a 2-high `accent` bar
under the item, like an underline tab). Badge: `danger` bubble with
`on-accent` caption digits, `icon` tall, at the item's end (collapsed: on the
icon's corner); dot: 8 across, `danger`. Disabled 45 %.

## Accessibility

- Web: a `<ul>` of links / buttons. A parent is a `<button aria-expanded
  aria-controls>`; popups are Base UI `Menu` with link items (arrow keys, Esc
  returns focus). A badge is read after the label ("Thông báo, 3 mới";
  strings `badgeCount`, `badgeDot`).
- Flutter: items are buttons, `selected` when current, named by their label
  even when collapsed; a parent exposes expanded / collapsed.
- Every item is at least 44 × 44.

## Tokens used

`paper-shade`, `ink`, `ink-soft`, `accent`, `accent-soft`, `danger`,
`on-accent`, `rule`; `control-md`, `hit`, `icon`, `nav-width`; `text-label`,
`text-caption`; `radius-md`, `radius-pill`; `duration-fast`, `ease-standard`;
focus tokens.
