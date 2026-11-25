# TreeSelect

A labelled field whose menu is a [Tree](tree.md): pick one node, several,
or check branches. React `TreeSelect` ↔ Flutter `ThTreeSelect` (one value) /
`ThMultiTreeSelect` (several).

## Anatomy

```
Phạm vi bài kiểm tra
┌─────────────────────────────────────────┐
│ [Chương 1 ×] [Bài 3 ×]              [v] │   single: the label; multiple: chips (as Select multiple)
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│ 🔍 Tìm…                                 │   search box (searchable), filters the tree via `query`
│ ▾ ☑ Chương 1. Số tự nhiên               │   the Tree, max 6.5 rows tall then it scrolls
│     ☑ Bài 1 …                           │
└─────────────────────────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `disabled`, `readOnly`, `required`, `name`, `placeholder`, `clearable` | | | Field props. |
| `items` | `TreeItem[]` | — | As Tree. |
| `multiple` | boolean | `false` | Several values, chips in the field. Flutter `ThMultiTreeSelect<T>`. |
| `checkable` | boolean | `false` | Checkboxes with the Tree's cascade; implies `multiple`. |
| `showCheckedStrategy` | `all` · `parent` · `child` | `parent` | Checkable: which checked values the field shows and reports — `parent`: a fully checked branch stands for its leaves; `child`: leaves only; `all`: both. |
| `value` / `defaultValue` | `string \| null` (single) · `string[]` (multiple) | — | |
| `onValueChange` | `(value) => void` | — | Flutter `onChanged`. |
| `searchable` | boolean | `true` | Accent-insensitive, via Tree `query`. |
| `onLoadChildren` | `(item) => Promise<void>` | — | As Tree. |
| `defaultExpanded` | `string[]` | ancestors of the value | |
| `maxTags` | number | — | As Select. |

Single: a pick closes the menu; branches can be picked unless
`selectableBranches={false}` (Flutter `selectableBranches`), in which case a
branch only opens.

## Accessibility

The field is a `combobox` with `aria-haspopup="tree"`; focus moves into the
search box (or the tree) on open and returns to the field on Esc / pick. The
tree keeps its own keyboard (see Tree). Chips as Select multiple.

## Tokens used

Select's and Tree's.
