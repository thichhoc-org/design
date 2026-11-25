# Select

A labelled single-choice field with its own menu. React `Select` (Base UI `Select`) ↔ Flutter `ThSelect` (a menu anchored to the field).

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

## Tokens used

`paper-card`, `paper-shade`, `ink`, `ink-faint`, `rule`, `rule-strong`,
`accent`, `danger`, `focus`; `control-md`, `hit`, `icon`; `text-label`, `text-body`,
`text-small`; `radius-md`, `radius-sm`; `elev-2`; `space-unit` (menu offset);
`duration-fast`, `ease-standard`, `ease-enter`.
