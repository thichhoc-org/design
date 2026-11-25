# Transfer

Two lists side by side — what is left, and what is chosen — with search and
buttons that move the ticked items across. Assigning students to a class,
subjects to a teacher. React `Transfer` ↔ Flutter `ThTransfer`.

## Anatomy

```
Học sinh lớp 6A                                              text-label (group name)
┌─ Chưa chọn ──────── 2/12 ┐         ┌─ Đã chọn ──────── 0/3 ┐  card per list: header with a
│ ☐ (select all)            │   [›]   │ ☐                      │  select-all checkbox and
│ 🔍 Tìm…                    │   [‹]   │ 🔍 Tìm…                 │  "ticked/total"; search field;
│ ☑ Nguyễn Lan Anh          │         │ ☐ Trần Minh            │  rows: checkbox + label
│ ☑ Lê Văn Bình             │         │ …                      │  (+ description), hit tall
│ …                         │         │                        │
└───────────────────────────┘         └────────────────────────┘
```

Below `sm` the lists stack (left on top) and the buttons turn into ↓ / ↑.
An empty list shows strings `noResults` while searching, else nothing.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `disabled` | | | Field props (a `group`). |
| `options` | `{ value, label, description?, disabled? }[]` | — | Every item, in display order. Flutter `ThTransferOption<T>`. |
| `value` / `defaultValue` | `string[]` | `[]` | Values in the right ("chosen") list, in `options` order. Flutter `List<T>`. |
| `onValueChange` | `(values) => void` | — | Flutter `onChanged` (null → disabled). |
| `titles` | `[string, string]` | strings `transferSource`, `transferTarget` | Flutter `sourceTitle`, `targetTitle`. |
| `searchable` | boolean | `true` | One search per list, accent-insensitive, matches marked. |
| `listHeight` | number (px) | 6.5 rows | Each list scrolls inside it; long lists are virtual (as Tree). |

Ticks are local state; moving clears them. Disabled items can't be ticked
or moved. Move buttons are named strings `moveTo` with the destination
title ("Chuyển sang “Đã chọn”") and are disabled with nothing ticked.

## Accessibility

Each list is a `group` named by its title, holding a select-all checkbox
(`aria-checked="mixed"` when some), a search box, and a list of checkboxes.
The count is announced after a move (strings `selectedCount`). Flutter: the
same as checkbox rows and buttons.

## Tokens used

`paper-card`, `rule`, `paper-shade`, `ink`, `ink-faint`; `radius-lg` (lists),
`radius-md`; `hit`; `text-label`, `text-small`, `text-body`.
