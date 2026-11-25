# SearchField

A TextField for search: a search icon, a clear button, Enter to search, a
loading state and recent searches. React `SearchField` ↔ Flutter `ThSearchField`.

## Anatomy

```
┌──────────────────────────────────────────┐
│ 🔍  Phân số…                     [◌] [×] │   prefix search icon; spinner while loading; clear
└──────────────────────────────────────────┘
Tìm gần đây                                    text-small, ink-faint (while focused and empty)
[ phân số ] [ hình học ] [ lớp 7A ]            small chips, 44 hit
```

## Props

Everything TextField takes except `type`, `multiline` and its row props, plus:

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | strings `search` | Defaults to "Tìm kiếm" and `hideLabel` defaults to `true`: a search box usually explains itself. Pass a visible label in a form. |
| `onSearch` | `(value: string) => void` | — | Enter (and picking a recent search). Not called on every keystroke; use `onValueChange` for search-as-you-type. |
| `loading` | boolean | `false` | A spinner inside the frame, before the clear button; the field stays editable. |
| `recent` | `string[]` | — | Recent searches, shown under the field while it is focused and empty. |
| `onRecentSelect` | `(value: string) => void` | — | Called with the picked recent search. Default: fills the field and calls `onSearch`. |
| `recentLabel` | string | strings `recentSearches` | Heading of the recent list. |
| `clearable` | boolean | `true` | |

Flutter: `ThSearchField(label:, onSearch:, loading:, recent:,
onRecentSelected:, recentLabel:, …)` plus the ThTextField parameters that
apply.

## States

As TextField. The recent list is inline (it pushes content down, it does not
float), so it never covers what is below on a phone.

## Accessibility

- Web: `<input type="search">` inside `role="search"`; `enterKeyHint="search"`.
  Flutter: `TextInputAction.search`.
- While loading the frame is `aria-busy="true"` and the spinner is labelled by
  strings `loading`.
- Recent searches are a list of buttons under a heading ("Tìm gần đây"); they
  are reachable with Tab after the field.

## Tokens used

TextField's, plus `paper-shade`, `ink-soft`; `radius-pill`.
