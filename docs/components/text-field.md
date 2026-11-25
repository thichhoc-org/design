# TextField

A labelled text input or textarea. React `TextField` (Base UI `Field`) ↔ Flutter `ThTextField`.
PasswordField, SearchField, NumberField, Autocomplete and Mentions are built on the
same frame, so the sizes, variants and states below hold for them too.

## Anatomy

```
Label                                                    text-label, ink
┌────────┬────────────────────────────────────────────┬───────┐
│ before │ [prefix]  value / placeholder  [×] [suffix] │ after │  height by size, radius md
└────────┴────────────────────────────────────────────┴───────┘
Hint — or the error in its place                12/100   text-small, ink-faint / danger
```

`before` / `after` are the **addons**: shaded boxes joined to the frame
(`https://`, `.thichhoc.com`, a unit). `prefix` / `suffix` sit **inside** the
frame. `×` is the clear button.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible, and the accessible name. |
| `hideLabel` | boolean | `false` | Keep the label as the accessible name only (a search box in a toolbar). |
| `hint` | node | — | Helper text; hidden while there is an error. |
| `error` | string | — | Marks the field invalid; an empty string is no error. |
| `size` | `sm` · `md` · `lg` | `md` | Height `control-sm` (36) · `control-md` (44) · `control-lg` (52), following density. Text stays `text-body` (16 px, so iOS never zooms). `sm` keeps a 44 hit area. |
| `variant` | `outlined` · `filled` · `borderless` | `outlined` | See Variants. |
| `prefix` / `suffix` | node | — | Inside the frame: an icon, a unit ("₫"), a small IconButton. |
| `addonBefore` / `addonAfter` | node | — | Outside the frame, joined to it. |
| `clearable` | boolean | `false` | A clear button while there is text (not when disabled or read-only). Clearing focuses the input. |
| `onClear` | `() => void` | — | After clearing (React also calls `onValueChange("")`). |
| `clearLabel` | string | strings `clear` | The clear button's accessible name. |
| `counter` | boolean | `false` | Character count under the field, end-aligned: `12`, or `12/100` with `maxLength`. |
| `maxLength` | number | — | Cuts input at this many characters. |
| `multiline` | boolean | `false` | A `<textarea>`. |
| `rows` | number | `3` | Lines shown when `multiline` (the minimum with `autosize`). |
| `autosize` | boolean | `false` | Multiline grows with its text from `rows` to `maxRows`, then scrolls; no resize handle. |
| `maxRows` | number | — | Cap for `autosize` (none = grows without limit). |
| `type` | `text` · `email` · `password` · `number` · `tel` | `text` | |
| `value` / `defaultValue` | string | — | Controlled / uncontrolled. |
| `onValueChange` | `(value: string) => void` | — | Every edit. Native `onChange` also works. |
| `disabled`, `readOnly`, `required`, `name`, `placeholder`, … | | | Any `<input>` attribute passes through. |
| `className` | string | — | Layout only, on the wrapper. |

Flutter `ThTextField` takes the same names: `label`, `hideLabel`, `hint`,
`error`, `size` (`ThFieldSize.sm/md/lg`), `variant`
(`ThFieldVariant.outlined/filled/borderless`), `prefix`, `suffix`,
`addonBefore`, `addonAfter`, `clearable`, `onClear`, `clearLabel`, `counter`,
`maxLength`, `multiline`, `rows`, `autosize`, `maxRows`, `type`, `enabled`,
`readOnly`, `controller` / `initialValue`, `onChanged`, `onSubmitted`.
Platform idiom: a Flutter multiline field has no resize handle, so without
`autosize` it still grows with its text from `rows` (as in v0.1); `maxRows`
caps it either way.

Every new prop is optional and defaults to the v0.1 look: existing call sites
render the same.

## Variants

| Variant | Frame | Use |
|---|---|---|
| `outlined` | `paper-card`, border `rule-strong` | Forms. The default; its border carries WCAG 1.4.11's 3:1. |
| `filled` | `paper-shade`, border invisible until hover (`rule-strong`) | Dense panels and filters where the layout already marks the field. |
| `borderless` | transparent, border invisible | Inline editing (a table cell, a title in place), toolbars. |

`filled` and `borderless` fall under 3:1 for the boundary, so use them only
where the label, placeholder or position already identifies the field. On
focus every variant turns its border `accent` and shows the focus ring; an
error turns the border `danger` in every variant.

## States

| State | Frame | Text |
|---|---|---|
| default | as the variant | `ink`, placeholder `ink-faint` |
| focus | border `accent` and the shared focus ring (ink + pollen halo) around the frame — on any focus, tap or click included (see README, Focus ring) | |
| error | border `danger` | error text `danger` |
| read-only | `paper-shade` (outlined, filled) | `ink` |
| disabled | `paper-shade`, border `rule` (outlined) | `ink-faint`, `not-allowed` cursor |

Addons: `paper-shade`, border `rule-strong` (`rule` when disabled), text
`ink-soft`, horizontal padding as the frame. The frame squares the corners it
shares with an addon; addons are drawn the same in every variant.

Inside a compact `Space` / `ThSpaceGroup` the outer pieces (the frame, or the
addons) square the corners they share with their neighbours (web: every piece
carries `data-th-join`; Flutter reads `ThJoin`).

## Accessibility

- The label is a real `<label>` tied to the control; clicking it — or anywhere
  on the frame — focuses the input.
- The hint, or the error, is the control's accessible description. With
  `counter` and `maxLength` the description also states the limit (strings
  `maxLength`, "Tối đa 100 ký tự"); the running count is not announced on
  every keystroke.
- `aria-invalid="true"` while there is an error. The error sits in an
  always-mounted `aria-live="polite"` region, so it is announced when it appears.
- The clear button is a real button named by `clearLabel`, with a 44 hit area.
- The border (`rule-strong`) passes 3:1 against `paper` and `paper-card` (WCAG 1.4.11).

## Tokens used

`paper-card`, `paper-shade`, `ink`, `ink-soft`, `ink-faint`, `rule`,
`rule-strong`, `accent`, `danger`, `focus`; `control-sm`, `control-md`,
`control-lg`, `hit`, `icon`; `text-label`, `text-body`, `text-small`;
`radius-md`; `duration-fast`, `ease-standard`.
