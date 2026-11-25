# Autocomplete

A text field that suggests matching options as you type; the text stays free.
React `Autocomplete` (Base UI `Autocomplete`) ↔ Flutter `ThAutocomplete`.
For a fixed choice use Select; Autocomplete's value is the text.

## Anatomy

```
Trường học                                     text-label
┌──────────────────────────────────────┐
│ le loi                          [◌]  │       TextField frame; spinner while loading
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│ THCS **Lê Lợi**                      │       popup: paper-card, border rule, elevation 2, radius md
│ THPT **Lê Lợi** — Quận 3             │       options 44 tall; the match is <mark>ed (bold, ink on accent-soft)
└──────────────────────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `prefix`, `placeholder`, `clearable` | | | As TextField. |
| `options` | `(string \| { value, label?, description? })[]` | — | The candidates. For async, replace them as the text changes. |
| `value` / `defaultValue` | string | — | The text in the field. |
| `onValueChange` | `(value: string) => void` | — | Every edit and every pick (the field then holds the option's `label`). Fetch async options here. |
| `onSelect` | `(option) => void` | — | Only when an option is picked. |
| `filter` | `(option, query) => boolean` \| `null` | accent-insensitive | `null` shows `options` as given (the server already filtered). |
| `loading` | boolean | `false` | Spinner in the frame; the popup shows strings `loading` instead of "no results". |
| `emptyText` | string | strings `noResults` | Shown when the text matches nothing. `""` = close the popup instead. |
| `highlight` | boolean | `true` | Mark the matched part of each option. |
| `disabled`, `readOnly`, `required`, `name` | | | |

Flutter: `ThAutocomplete<T>(label:, options: [ThAutocompleteOption(value:,
label:, description:)], controller: / initialValue:, onChanged:, onSelected:,
filter:, loading:, emptyText:, highlight:, …)` plus the ThTextField
parameters that apply. The menu is anchored like ThSelect's.

## Matching (shared util)

Vietnamese users type without accents ("le loi", "nguyen"), so the default
filter folds both sides: lower case, accents and tone marks stripped, `đ` →
`d`; composed (NFC) and decomposed (NFD) text match alike. Every word of the
query must appear somewhere in the label (any order): "anh lan" matches
"Nguyễn Lan Anh". The same util highlights: it returns the matched ranges
in the **original** string, so the mark covers "Lê Lợi", accents included.

- React: `foldText(text)`, `textMatches(text, query)`, `matchRanges(text, query)`
  from `@thichhoc-org/ui` (`text-match.ts`).
- Flutter: `ThTextMatch.fold`, `ThTextMatch.matches`, `ThTextMatch.ranges`
  (`lib/src/text_match.dart`).

Both have the same test table.

## States

As TextField. Option: highlighted (keyboard or hover) `paper-shade`;
disabled 45 %. Popup opens on typing (not on focus) and on ↓.

## Accessibility

- `role="combobox"` with `aria-autocomplete="list"`, `aria-expanded`,
  `aria-activedescendant` on the input; the popup is a `listbox`. Focus stays
  in the input; ↑ / ↓ move the highlight, Enter picks, Esc closes (a second
  Esc clears on web).
- Flutter: the field keeps focus; options are buttons in the overlay with the
  highlighted one marked selected; ↑ / ↓ / Enter / Esc work with a keyboard.
- The result count is announced politely after typing ("3 kết quả", strings
  `resultCount`).

## Tokens used

TextField's, plus `paper-shade`, `accent-soft`, `rule`; `elevation-2`; `hit`;
`radius-sm`.
