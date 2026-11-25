# Cascader

A labelled field that picks a path through nested options — Tỉnh/Thành →
Phường/Xã. React `Cascader` ↔ Flutter `ThCascader`. The app supplies the
data (all of it, or level by level with `onLoadChildren`); the library
ships none. Stories, tests and the gallery use a small sample of the 34
provinces and cities after the 2025 merger with a few wards each — not the
whole country.

## Anatomy

```
Địa chỉ
┌──────────────────────────────────────┐
│ Hà Nội / Phường Ba Đình          [v] │     the path, joined by " / "; typing searches (searchable)
└──────────────────────────────────────┘
┌──────────────────┬───────────────────┐
│ An Giang         │ Phường Ba Đình  ✓ │     one column per level (min 12 rem, max 6.5 rows tall);
│ Hà Nội         › │ Phường Cửa Nam    │     the open item paper-shade, the chosen path accent;
│ Huế            › │ Phường Hoàn Kiếm  │     › marks a branch, a spinner one that is loading
└──────────────────┴───────────────────┘
```

**Phones** (below `sm`): one level at a time, full field width; a first row
"‹ Hà Nội" (strings `back` + the parent) goes back up.

**Search** (typing in the field): every path whose labels match all the
words, accent-insensitive across levels ("ba dinh ha noi" finds "Hà Nội /
Phường Ba Đình"), listed flat with the match marked; only leaves (or any
level with `changeOnSelect`) are listed.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `disabled`, `readOnly`, `required`, `name`, `placeholder`, `clearable` | | | Field props. `name` submits the last value. |
| `options` | `CascaderOption[]` | — | `{ value: string, label: string, children?, disabled?, isLeaf? }`. `isLeaf: false` without `children` = load on open. Flutter `ThCascaderOption<T>`. |
| `value` / `defaultValue` | `string[] \| null` | — | The path of values, root first. Flutter `List<T>?`. |
| `onValueChange` | `(path, options) => void` | — | `options` are the picked option objects. Flutter `onChanged: ValueChanged<List<T>?>?` (null clears). |
| `onLoadChildren` | `(option) => Promise<void>` | — | Called when a not-yet-loaded branch opens; the app adds its `children` to `options`. A spinner shows until the promise settles. Flutter `Future<void> Function(ThCascaderOption<T>)`. |
| `changeOnSelect` | boolean | `false` | Any level can be picked, not only leaves. |
| `searchable` | boolean | `true` | |
| `separator` | string | `" / "` | |
| `displayRender` | `(labels) => string` | joined by `separator` | |

## Accessibility

- The field is a `combobox` (Base UI Popover on the web); each column is a
  `listbox` labelled by its parent's label (the first by `label`); items are
  `option`s with `aria-selected` on the chosen path and `aria-haspopup` /
  `aria-expanded` on branches.
- Keyboard: ↓ opens; ↑ ↓ move in a column; → or Enter on a branch opens it
  and moves into it; ← goes back a column; Enter on a leaf picks and closes;
  Esc closes. Search results: ↑ ↓ and Enter.
- Flutter: options are buttons (branches with a hint "›"), the same keys
  with a hardware keyboard.

## Tokens used

Select's, plus `paper-shade` (open item), `rule` (column dividers).
