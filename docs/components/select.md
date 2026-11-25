# Select

A labelled choice field with its own menu. React `Select` ↔ Flutter
`ThSelect` (one value) / `ThMultiSelect` (several). The plain single choice
is Base UI `Select`; search, multiple, tags and creatable use Base UI
`Combobox` (an input inside the field). Flutter: a menu anchored to the field.

## Anatomy

The field looks like a [TextField](text-field.md) with the chosen label (or
the placeholder) and a chevron. The menu opens under the field, at least as
wide as it, on `paper-card` with a `rule` border and `elev-2`; the chosen
item is semibold `accent` with a check.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible, and the accessible name. |
| `options` | `{ value, label, disabled? }[]` | — | |
| `placeholder` | string | — | Shown while nothing is chosen. |
| `hint` | node | — | Replaced by `error`. |
| `error` | string | — | |
| `value` / `defaultValue` | string \| null | — | `null` = nothing chosen. |
| `onValueChange` | `(value) => void` | — | |
| `disabled`, `readOnly`, `required`, `name` | | | |
| `className` | string | — | Layout only. |

## States

As TextField: focus and open (border `accent`; the shared focus ring on keyboard focus only — the trigger is a button, unlike a text field), error, read-only,
disabled. Menu items: highlighted `paper-shade`, selected `accent` + check,
disabled 45 %. The chevron turns over while open (`duration-fast`).

## Accessibility

- The trigger is a `combobox` named by the label; the menu is a `listbox`.
- Keyboard: Enter / Space / ↓ open, ↑ ↓ move, Enter picks, Esc closes and
  returns focus to the field. Typing a letter jumps to a matching option.
- Error: `aria-invalid` and `aria-describedby` on the trigger, text in a live region.
- Items are at least `hit` (44) tall.

## Extensions (Data entry II, #36)

Every prop above keeps its meaning and default: a Select without the new
props renders exactly as before.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `hideLabel`, `size`, `variant` | | `false`, `md`, `outlined` | The shared field props of Data entry I. |
| `options[].group` | string | — | Options with the same `group` are listed together under a heading, in order of first appearance. |
| `options[].description` | string | — | A second line in the menu. |
| `multiple` | boolean | `false` | Value is `T[]`; chosen options show as chips (each with a × named strings `removeItem`); Backspace in the empty input removes the last. The menu stays open while picking. Flutter: **`ThMultiSelect<T>`** (`values`, `onChanged: ValueChanged<List<T>>?`) — a Dart field has one type. |
| `searchable` | boolean | `false` (`true` with `creatable` or `onSearch`) | An input in the field filters the options, accent-insensitive (`textMatches` / `ThTextMatch`), with the match marked. |
| `creatable` | boolean | `false` | When the text matches no label exactly, a first row "Thêm “…”" (strings `createOption`) adds it. **Tags mode** = `multiple` + `creatable`: free values. |
| `onCreate` | `(label) => T \| void` | value = label | Turns typed text into a value (and the app adds the option). Flutter `T Function(String label)?`, required unless `T` is `String`. |
| `onSearch` | `(query) => void` | — | Async: fetch and replace `options`; implies `filter: null` (the server filtered). |
| `loading` | boolean | `false` | Spinner in the field; the menu says strings `loading`. |
| `filter` | `(option, query) => boolean` \| `null` | accent-insensitive | As Autocomplete. |
| `emptyText` | string | strings `noResults` | |
| `virtualized` | boolean | auto: more than 100 options | Only the rows in view are rendered (web `useRowWindow`, Flutter `ListView.builder`); fixed row height (`hit`), one line per option. Not with groups. Web: a plain Select over the threshold becomes searchable (the virtual list lives in the Combobox). |
| `clearable` | boolean | `false` | A clear button while something is chosen; a single Select then reports `null` (web: only `clearable` Selects type `onValueChange` as `(value: T \| null)`, so v0.1 handlers keep compiling). |
| `maxTags` | number | — | Multiple: chips beyond it collapse into "+n" (strings `selectedCount` is read). |

Keyboard (searchable / multiple): typing filters, ↑ ↓ move, Enter picks
(toggles in multiple), Esc closes then clears the text, ← from the start of
the input walks the chips, Backspace / Delete removes one. The result count
is announced (strings `resultCount`).

Flutter: `ThSelect<T>` gains `hideLabel`, `size`, `variant`, `searchable`,
`creatable`, `onCreate`, `onSearch`, `loading`, `filter`, `emptyText`,
`clearable`, `onClear`; `ThSelectOption` gains `group` and `description`.
`ThMultiSelect<T>` takes the same plus `values`, `maxTags`. Clearing a
single `ThSelect` calls `onClear`, or `onChanged(null)` when `T` is nullable
(`ThSelect<String?>`) — `ValueChanged<T>` cannot carry null otherwise. As on
the web, more than 100 options make the field searchable; Flutter's lazy
list also works with groups.

## Tokens used

`paper-card`, `paper-shade`, `ink`, `ink-faint`, `rule`, `rule-strong`,
`accent`, `danger`, `focus`; `control-md`, `hit`, `icon`; `text-label`, `text-body`,
`text-small`; `radius-md`, `radius-sm`; `elev-2`; `space-unit` (menu offset);
`duration-fast`, `ease-standard`, `ease-enter`; chips: `paper-shade`, `radius-sm`, `text-small`.
