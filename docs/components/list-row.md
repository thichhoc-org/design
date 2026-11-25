# ListRow

One row of a list. React `ListRow` ↔ Flutter `ThListRow`.

## Anatomy

```
[leading]  Title                       [trailing]  ›
           Subtitle
```

Min height 56 (14 units), padding 4 units across and 2 down, gap 3 units.
Title `body` semibold `ink`, subtitle `small` `ink-faint`, both truncate.
Rows carry no dividers themselves; the list adds them (`divide-y divide-rule`,
or [List](list.md)). With a `description` or `meta` (Ant's item meta) the row
grows, and `leading` and `trailing` align to the top instead of the centre.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node | — | |
| `subtitle` | node | — | Data, not a sentence. |
| `leading` | node | — | Avatar, icon (sized `icon`), thumbnail. |
| `trailing` | node | — | Badge, value. |
| `description` | node / String | — | (#34) A sentence under the title and subtitle: `small` `ink-soft`, wraps. |
| `meta` | node (Flutter `List<Widget>`) | — | (#34) A row under the text — Tags, Badges, a time — wrapping, 2 units apart, 1 unit below. |
| `chevron` | boolean | `false` | The row opens another screen. |
| `onClick` | handler | — | Makes the row a `<button>`. This is the contract's `onPress`. |
| `href` / `render` | | — | Makes the row a link (`render` for next/link). |
| `disabled` | boolean | `false` | 45 %, ignores presses. |
| `className` | string | — | Layout only. |

## States

pressable rows: hover and pressed `paper-shade`; focus (keyboard only): the
shared focus ring drawn inside the row — ink on the edge, pollen inside — so a
card does not clip it. Disabled: 45 %.

## Accessibility

- A plain row is a `<div>`; a pressable row is one `<button>` or `<a>` whose
  name is its text. Do not put another interactive control in a pressable row
  — a setting row is a `Switch` (whose row is itself the target).
- The chevron is decorative (`aria-hidden`).

## Tokens used

`ink`, `ink-soft`, `ink-faint`, `paper-shade`, `focus`; `icon`;
`text-body`, `text-small`; `space-unit`; `duration-fast`, `ease-standard`.
