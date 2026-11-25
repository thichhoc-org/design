# Mentions

A multiline text field where `@` suggests people and `#` suggests topics
(chat, comments). React `Mentions` ↔ Flutter `ThMentions`.

## Anatomy

```
Bình luận                                        text-label
┌────────────────────────────────────────────┐
│ Cảm ơn @lan                                │   TextField frame, multiline (autosize)
└────────────────────────────────────────────┘
┌──────────────────────┐
│ (LA) **Lan** Anh     │                          popup under the field, like Autocomplete's
│ (LH) **Lan** Hương   │
└──────────────────────┘
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `placeholder`, `rows`, `maxRows`, `maxLength`, `counter` | | | As TextField (multiline, `autosize` on). |
| `value` / `defaultValue` | string | — | Plain text; a mention is written as its trigger + `value` ("@lan.anh"). |
| `onValueChange` | `(value: string) => void` | — | |
| `sources` | `{ [trigger: string]: { value, label, description? }[] }` | — | One list per trigger: `{ "@": people, "#": topics }`. Any single character can be a trigger. |
| `onSearch` | `(trigger, query) => void` | — | Called as the query after a trigger changes; replace `sources[trigger]` for async lists. |
| `onMention` | `(trigger, option) => void` | — | After an option is inserted. |
| `loading` | boolean | `false` | The popup shows strings `loading`. |
| `filter` | as Autocomplete | accent-insensitive | |
| `disabled`, `readOnly`, `required`, `name` | | | |

A trigger starts a query only at the start of the text or after whitespace,
and the query ends at whitespace — "lan@thichhoc.com" never opens the popup.
Picking an option replaces the trigger and query with trigger + `value` and a
space, and puts the caret after it.

Flutter: `ThMentions(label:, sources: Map<String, List<ThMentionOption>>,
onSearch:, onMention:, controller: / initialValue:, onChanged:, loading:,
filter:, …)` plus the ThTextField parameters that apply.

## States

As TextField and Autocomplete. The popup sits under the field (not at the
caret), so it never covers the line being typed.

## Accessibility

- The textarea is a `combobox` (`aria-autocomplete="list"`,
  `aria-expanded`, `aria-activedescendant`) while a query is open; the popup
  is a `listbox`. ↑ / ↓ move, Enter or Tab inserts, Esc closes and keeps the
  typed text.
- Flutter: as ThAutocomplete.

## Tokens used

Autocomplete's.
