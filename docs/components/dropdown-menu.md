# DropdownMenu

A short list of commands that opens from a trigger: a "⋯" button, a split
button's arrow, a right-click. React `DropdownMenu`
(`packages/ui/src/dropdown-menu.tsx`, Base UI `Menu` / `ContextMenu`) ↔
Flutter `ThDropdownMenu`. Contract row: [README](README.md#navigation-30).

## Anatomy

```
[ ⋯ ]
┌────────────────────────────┐
│ ✎  Đổi tên            F2   │  item: icon, label, shortcut
│ ⧉  Nhân bản         ⌘D     │
│ ───────────────────────── │  divider
│ CHIA SẺ                    │  group label
│ ⇗  Sao chép liên kết       │
│ ───────────────────────── │
│ 🗑  Xoá lớp                │  danger item
└────────────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | entries | — | Items, groups and dividers, see below. |
| `children` (web) / `builder` (Flutter) | element / `(context, menu)` | — | The trigger. Web: one element (a Button, an IconButton) that becomes the trigger; with `openOn="context"`, the area that is right-clicked. Flutter: `builder(context, ThDropdownMenuController menu)` returns the trigger and calls `menu.toggle` from its `onPressed`. |
| `openOn` | `click` · `hover` · `context` | `click` | `hover` opens on pointer hover (still opens on click and keyboard); `context` opens at the pointer on right-click or long-press. |
| `side` | `bottom` · `top` | `bottom` | Flips when there is no room. |
| `align` | `start` · `end` | `start` | |
| `open`, `defaultOpen`, `onOpenChange` | web | — | Flutter: the controller (`open`, `close`, `toggle`, `isOpen`). |
| `label` | string | — | Accessible name of the menu (defaults to the trigger's). |

Entries (Flutter classes in brackets):

| Entry | Fields |
|---|---|
| item (`ThDropdownMenuItem`) | `label`, `icon`, `shortcut` (text, e.g. "⌘D"), `danger`, `disabled`, `checked` (a tick at the end; `menuitemcheckbox`), `onClick` (Flutter `onPressed`), `href` / `render` (web: a link item) |
| `{ type: "group", label, items }` (`ThDropdownMenuGroup`) | A caption heading over a few items. |
| `{ type: "divider" }` (`ThDropdownMenuDivider`) | A hairline between sets. |

## Look

Popup as Select's: `paper-card`, `rule` border, `radius-md`, `elev-2`
(none in dark), 4 inner padding, at least 192 wide (`space.unit` × 48), max
height the room available, scrolls. Items `hit` tall, `radius-sm`, 12 side
padding, `text-body` `ink`; icon `icon` size `ink-soft`; shortcut
`text-small` `ink-faint` at the end. Highlight `paper-shade`. Danger: `danger`
text and icon, highlight `danger-soft`. Group label: `text-caption`
`ink-faint`. Divider: 1 `rule`, 4 above and below. Disabled 45 %. Opens with
a 95 % → 100 % scale and fade on `duration-fast`.

## Accessibility

- `menu` / `menuitem` (`menuitemcheckbox` when `checked` is set), the trigger
  `aria-haspopup` + `aria-expanded`. ↑↓ move, Home / End, type-ahead (web),
  Enter / Space activate, Esc closes and returns focus to the trigger.
- Flutter: focus moves to the first item on open, arrow keys move it, Esc or a
  tap outside closes and focus returns to the trigger.
- Items are at least 44 tall.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `ink`, `ink-soft`, `ink-faint`, `danger`,
`danger-soft`; `hit`, `icon`; `text-body`, `text-small`, `text-caption`;
`radius-md`, `radius-sm`; `elev-2`; `duration-fast`, `ease-enter`.
