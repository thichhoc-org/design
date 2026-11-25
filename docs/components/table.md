# Table

A data table: sortable, filterable, selectable, with expandable rows, fixed
header and columns, resizable columns and virtual scrolling; on phones the rows
become cards. React `Table` (`packages/ui/src/table.tsx`) ↔ Flutter `ThTable`
(`flutter/thichhoc_ui/lib/src/widgets/table.dart`). Static pages: `.th-table`
(below). Contract row: [README](README.md#data-display-i-26).

**The data stays in the app.** Sort, filters, search, page, selection and
expansion are controlled: the table draws them and reports changes, the app
sorts, filters and pages its rows (on the server, or with the client helpers
`sortRows` / `filterRows` ↔ `thSortRows` / `thFilterRows`).

## Anatomy

```
 Tìm kiếm [🔍 ……………………]                        [toolbar slot]   ◌ (busy)
 ┌──────────────────────────────────────────────────────────────────┐
 │ ☐ │   │ Họ tên ↑ │ Lớp ≡ │      Điểm      │ Học phí ⇅ ┃│         │  header: paper-shade, label type, 44 tall,
 │   │   │          │       │ Toán ⇅ │ Văn ⇅ │           ┃│         │  sticky; groups = a second header row
 ├───┼───┼──────────┼───────┼────────┼───────┼───────────╂┼─────────┤
 │ ☐ │ › │ Lan Anh  │ 9A    │   8.5  │  7.0  │ 1.200.000 ┃│  ✎  🗑  │  row: `row` tall (56 / 44 compact),
 │ ☑ │ ⌄ │ Minh Khoa│ 9B    │   7    │  6.5  │ 1.350.000 ┃│  ✎  🗑  │  selected = accent-soft
 │   detail of the expanded row (paper-shade)                       │
 ├──────────────────────────────────────────────────────────────────┤
 │       Trung bình             │   7.75 │  6.75 │                   │  summary: paper-shade, rule-strong top, sticky
 └──────────────────────────────────────────────────────────────────┘
 1–10 trong 132                                     [pagination slot]
```

The frame is `paper-card` with a `rule` border and `radius-lg`; rows are split
by `rule` hairlines. Numeric columns align to the end in **tabular figures**.

**Tabular figures.** Be Vietnam Pro (the body face) has **no `tnum`
feature** and proportional digits ("1" is 385 units, "0" 676), so
`font-variant-numeric: tabular-nums` does nothing with it. Numeric cells use
the mono face (`font.mono`, JetBrains Mono: "numbers that must align"), whose
digits are all one width; headers stay in the body face.

**Cards (phones).** Below `sm` (640) each row is a card: the title column
(`card: "title"`, else the first column) as a semibold heading with the
selection box before it and the row actions after it, then one `label: value`
line per other column (`card: "hidden"` leaves one out; a grouped column reads
"Điểm · Toán"), then a "Xem thêm" toggle for the detail. Above the cards: a
"Sắp xếp theo" Select (one option per sortable column and direction), a
filter button per filterable column and "Chọn mọi hàng trên trang". The
summary is a last `paper-shade` card. Horizontal scrolling is never the
default on a phone. Flutter: cards below `sm` of the table's own width,
the table from `sm` (tablets).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Accessible name of the table / card list. |
| `caption` | node / String | — | Visible caption above. |
| `columns` | `TableColumn[]` | — | See below. |
| `rows` | T[] | — | This page (or all rows when `virtual`). |
| `rowKey` | (row) → string | — | Stable and unique. |
| `sort` / `onSortChange` (`onSortChanged`) | `{ key, direction: asc · desc }[]` | `[]` | First = primary. A header click cycles ascending → descending → unsorted. |
| `multiSort` | bool | false | A click adds the column as a further key instead of replacing the sort. |
| `filters` / `onFiltersChange` (`onFiltersChanged`) | column key → values | `{}` | From each column's filter menu. |
| `search` | `{ value, onValueChange, label?, placeholder? }` (Flutter `ThTableSearch`) | — | A TextField above the table. |
| `toolbar` | node / Widget | — | Beside the search. |
| `selection` | `{ mode: checkbox · radio, selected, onSelectedChange, all, onAllChange, disabled(row) }` | — | Keys of selected rows. `all` = every row of the query, also on other pages. |
| `expandable` | `{ render(row), expanded, onExpandedChange, canExpand(row) }` | — | Detail under the row (table) or in the card. Not in virtual mode. |
| `rowActions` | (row) → node / Widget | — | A last column that stays in view (sticky end). |
| `actionsWidth` | number | 88 (2 × hit) | Width of that column. |
| `onRowActivate` (`onRowActivated`) | (row) → void | — | Enter on a focused row, a click (tap) on it outside its controls. |
| `summary` | column key → node / String | — | Totals row at the foot (sticky). |
| `loading` | bool | false | No rows: skeleton rows. With rows: they stay, a spinner shows. |
| `error` / `onRetry` | node or `true` / () → void | — | Error state (EmptyState `danger`, "Không tải được dữ liệu") with "Thử lại". |
| `empty` | node / Widget | EmptyState "Không có dữ liệu" | |
| `page` | `{ page (1-based), pageSize, total, onPageChange }` | — | Prints "21–40 trong 532"; numbers rows across pages for screen readers. |
| `pagination` | node, or (page) → node / Widget | — | The footer's pager slot (Pagination). |
| `layout` | `auto` · `table` · `cards` | `auto` | |
| `density` | `comfortable` · `compact` | theme | Row height `row` (56 / 44). |
| `maxHeight` | number / CSS length | — | Web: scroll inside with the header and summary fixed. Flutter: a bounded height does the same. |
| `virtual` | bool | false | Only the rows in view are rendered (10 000+ rows). Fixed row height, one-line cells. Flutter's list is always lazy. |

### `TableColumn` (Flutter `ThTableColumn`)

| Field | Notes |
|---|---|
| `key` | Unique: the key of sort, filters, summary. |
| `header` | Header text and the card line's label. |
| `group` | Neighbouring columns with the same group share a header above them. |
| `value(row)` | Plain value: sorting/filtering helpers, default cell, card line, the row's name. Default `row[key]` (web). |
| `cell(row, index)` | Render slot. |
| `numeric` | End-aligned, tabular figures. |
| `align` | `start` · `center` · `end` (default end when numeric). |
| `width`, `minWidth` | px. Web: any width switches to a fixed layout. Flutter: columns without a width share the rest (min 160); when every column has one, spare room is shared in proportion, as the web's fixed layout does. Resize minimum 64. |
| `ellipsis` | One line with "…"; the full text in a tooltip. Always on in virtual mode. |
| `sortable` | The header becomes a sort button. |
| `filter` | `{ options: { value, label }[], multiple = true }` → a filter menu (web: Base UI Menu with check items; Flutter: a bottom sheet of checkboxes or radios with "Bỏ lọc" — touch-first). |
| `fixed` | `start` · `end`: stays in view while the table scrolls sideways (the selection and expand columns join the start). |
| `resizable` | A handle on the header's end edge: drag, or ← → by 16, Home = minimum. |
| `card` | `title` · `field` · `hidden`. |

## States

- **Row**: hover `paper-shade` (pointer), selected `accent-soft`, focus the
  inset focus ring (keyboard only), disabled box at 45 %.
- **Sorted header**: text and arrow `accent`; ↑ ascending, ↓ descending, ⇅
  sortable but unsorted (`ink-faint`); a secondary key shows its priority number.
- **Filtered**: the filter button turns `accent` with a dot (cards: an accent
  border and the count).
- **Select all**: after a whole page is ticked and `page.total` is larger, a
  bar offers "Chọn tất cả 532 hàng"; once chosen it says "Đã chọn tất cả 532
  hàng." with "Bỏ chọn".
- **Loading / empty / error** as above; **compact** density shrinks rows to 44.

## Accessibility

- Web: a real `<table>` (`aria-label`), `<th scope="col">` headers (groups
  `scope="colgroup"`), the title column is `<th scope="row">`, summary in
  `<tfoot>`. Paged or virtual tables set `aria-rowcount` and each row's
  `aria-rowindex`, so "row 25 of 533" is right on page 3 and for rows that are
  not rendered.
- Sortable headers: a button inside the `th`, which carries `aria-sort`
  (`ascending` / `descending` on the primary key, `none` on other sortable
  columns); a secondary key adds its direction to the button's name.
- **Keyboard rows** (roving tabindex: the body is one tab stop): ↑ ↓ move,
  Home / End, PageUp / PageDown by 10, Space toggles selection, Enter
  activates, → expands, ← collapses (mirrored right-to-left). Row checkboxes
  and expand toggles are out of the tab order (the row drives them); row
  actions keep theirs. Selected rows carry `aria-selected`.
- Checkboxes are named "Chọn {row}", the header box "Chọn mọi hàng trên
  trang" (mixed when part of the page is ticked), expand toggles "Chi tiết:
  {row}" with `aria-expanded` / `aria-controls`, filter buttons "Lọc theo
  {column}" (with the active count), resize handles are `separator`s named
  "Đổi độ rộng cột {column}" with `aria-valuenow`.
- Cards: a list named `label`; each card a group named by its title, with a
  `<dl>` of label: value. Error is `role="alert"`; the select-all bar is in a
  polite live region.
- Flutter: lazy lists cannot nest rows directly under a table node
  (`SemanticsRole.table` requires its rows as direct children), so each row
  is one merged node read as "Họ tên: Lan Anh, Lớp: 9A, …" with selected /
  expanded state and tap = activate; header buttons say their sort state
  ("Điểm, tăng dần"); rows take ↑ ↓ Home End, Space, Enter, → ← on a hardware
  keyboard.
- 44 px targets: header buttons, boxes (in a 44 cell), toggles, card buttons.

## Built-in strings

`tableEmpty`, `tableError`, `tableRetry`, `tableSearch`, `tableSelectRow`,
`tableSelectPage`, `tableSelectAll`, `tableSelectedPage`, `tableSelectedAll`,
`tableClearSelection`, `tableRowDetails`, `tableActions`, `tableFilter`,
`tableClearFilter`, `tableSortBy`, `tableSortNone`, `tableSortAscending`,
`tableSortDescending`, `tableResize`, `tableRange` (`{name}` slots filled by
the table), plus `expand` / `collapse` on cards — in `strings.ts` and
`ThStrings`.

## Static pages

`.th-table` (in `th-prose` too) is the read-only table: `.th-table--data`
gives it the component's frame (border, `paper-shade` header, row hairlines,
`row` height, hover), `.th-table--sticky` fixes the header inside a
`.th-table-wrap` with a max height, `.th-num` marks a numeric cell (end,
mono, tabular), `.th-table__summary` styles a `<tfoot>` row. Sorting,
selection and cards need script: use the component.

## Tokens used

`paper`, `paper-card`, `paper-shade`, `ink`, `ink-soft`, `ink-faint`, `rule`,
`rule-strong`, `accent`, `accent-soft`, `on-accent`, `danger`, focus tokens;
`row` (density), `hit`, `icon`, `icon-sm`, `control-md`, `space-unit`,
`inset`; `text-label`, `text-body`, `text-small`, `text-caption`, `font.mono`;
`radius-lg`, `radius-md`, `radius-sm`, `radius-pill`; `elev-2` (menus);
`duration-fast`, `ease-standard`, `ease-enter`; breakpoint `sm`.
