# Tree

A hierarchy that opens level by level — a curriculum (môn → chương → bài),
folders, an org chart — with selection, checkboxes, drag to reorder, async
children and virtual scrolling. React `Tree` ↔ Flutter `ThTree`.
[TreeSelect](tree-select.md) puts it in a field. (Listed under Data display
II, #34; built with Data entry II, #36, which shares it.)

## Anatomy

```
▾ ☑ Toán 6                            row: hit tall (44); indent 6 units per level
    ▸ ☐ Chương 1. Số tự nhiên         chevron toggles (turns 90° on open, duration-fast)
    ▾ ▣ Chương 2. Hình học            checkbox: checked · mixed · unchecked
         ☑ Bài 1. Điểm, đường thẳng   selected row: accent-soft fill, ink text
         ◌ Bài 2. …                   loading children: spinner in place of the chevron
```

While dragging (`draggable`), a 2 px `accent` line marks *before* / *after*
the hovered row, or the row itself is outlined for *inside*.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Accessible name of the tree (required). |
| `items` | `TreeItem[]` | — | `{ value: string, label: string, children?, disabled?, isLeaf?, icon? }`. `isLeaf: false` without `children` = load on expand. Flutter `ThTreeItem<T>` (`icon` is `IconData?`). |
| `expanded` / `defaultExpanded` / `onExpandedChange` | `string[]` | `[]` | Open branches. Flutter `expanded` + `onExpandedChanged`, or uncontrolled `initiallyExpanded`. |
| `selectionMode` | `none` · `single` · `multiple` | `single` | Flutter `ThTreeSelectionMode`. |
| `selected` / `defaultSelected` / `onSelectedChange` | `string[]` | `[]` | Picked rows (a click or Enter). Flutter `selected` + `onSelectedChanged`. |
| `checkable` | boolean | `false` | A checkbox per row. Checking a branch checks every enabled descendant; a branch is checked when all its enabled leaves are, mixed when some are. |
| `checked` / `defaultChecked` / `onCheckedChange` | `string[]` | `[]` | The checked values: every checked leaf **and** every fully checked branch. Flutter `checked` + `onCheckedChanged`. |
| `onLoadChildren` | `(item) => Promise<void>` | — | The app adds `children`; a spinner shows meanwhile. |
| `draggable` | boolean | `false` | Rows can be dragged (web: HTML drag and drop; Flutter: long-press, or drag the grip on a pointer device). |
| `onMove` | `({ value, target, position }) => void` | — | `position`: `before` · `after` · `inside`. The app reorders `items`. A row cannot be dropped into itself or its descendants. Keyboard: Alt + ↑ / ↓ moves the focused row before its previous / after its next sibling (same callback). |
| `height` | number (px) | — | Scrolls inside this height. With `height`, rows are **virtual** (only the visible ones render, fixed row height `hit`), so 10 000 rows stay fast. |
| `query` | string | — | Shows only items whose label matches (accent-insensitive) and their ancestors, all open, with the match marked. TreeSelect's search uses it. |
| `renderLabel` | `(item) => ReactNode` | label | Extra content in a row (a badge). Flutter `labelBuilder`. |

## Accessibility

- `role="tree"` named by `label` (`aria-multiselectable` in multiple mode);
  rows are `treeitem`s with `aria-level`, `aria-setsize`, `aria-posinset`,
  `aria-expanded` on branches, `aria-selected` (selection) or `aria-checked`
  (`true` · `false` · `mixed`, checkable), `aria-busy` while loading.
- One roving tab stop. ↑ ↓ previous / next visible row; → opens a branch,
  then moves to its first child; ← closes, then moves to the parent; Home /
  End first / last row; Enter selects; Space checks (checkable) or selects;
  typing a letter jumps to the next row starting with it.
- Flutter: rows are `Semantics(button, expanded / checked / selected)`;
  the same keys with a hardware keyboard.

## Tokens used

`ink`, `ink-soft`, `ink-faint`, `paper-shade` (hover), `accent-soft`
(selected), `accent` (drop line, checkbox); `hit`, `icon`, `icon-sm`;
`radius-sm`; `text-body`; `duration-fast`.

`@thichhoc-org/css`: `.th-tree` — nested `<ul>` of `<details>` / `<summary>`, a
static outline (a course syllabus on a page) that opens without script.
