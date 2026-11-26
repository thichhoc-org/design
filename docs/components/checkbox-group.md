# CheckboxGroup

Pick any number of a few options, with an optional "select all".
React `CheckboxGroup` (Base UI `CheckboxGroup` + `Checkbox`) ↔ Flutter `ThCheckboxGroup`.

## Anatomy

```
Môn học quan tâm                     text-label (names the group)
[–] Chọn tất cả                      optional parent: indeterminate while some are ticked
    [x] Toán
    [ ] Ngữ văn                      options: Checkbox rows (44 tall), indented under the parent
    [x] Tiếng Anh
Hint — or the error in its place
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | The question; names the group. |
| `options` | `{ value, label, description?, disabled? }[]` | — | |
| `value` / `defaultValue` | string[] | — | The ticked values, in option order. |
| `onValueChange` | `(value: string[]) => void` | — | |
| `selectAll` | boolean \| string | `false` | A parent checkbox; a string replaces its label (default strings `selectAll`, "Chọn tất cả"). It ticks / unticks every enabled option. |
| `orientation` | `vertical` · `horizontal` | `vertical` | Horizontal wraps (short options: weekdays). |
| `hint`, `error` | | | As TextField; the error is announced and describes the group. |
| `disabled`, `name` | | | |

Flutter: `ThCheckboxGroup<T>(label:, options: [ThCheckboxOption(value:,
label:, description:, enabled:)], value: List<T>, onChanged:, selectAll:,
selectAllLabel:, orientation: Axis, hint:, error:)`; `onChanged` null →
disabled.

## States

Each option is a Checkbox (see checkbox.md). The parent is checked when every
enabled option is ticked, indeterminate when some are, unchecked when none.

## Accessibility

- `role="group"` named by the label, described by the hint or error.
- The parent controls the options (`aria-controls`), announced as "mixed"
  while partly ticked.

## Tokens used

Checkbox's, plus `text-label`, `text-small`, `danger`.
