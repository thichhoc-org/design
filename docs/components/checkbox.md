# Checkbox

A tick box with its label. React `Checkbox` (Base UI `Checkbox`) ↔ Flutter `ThCheckbox`.

## Anatomy

```
[■]  Label                 text-body, ink
     Description           text-small, ink-faint
```

The box is `icon` (20) square, radius `sm`, a 2-wide `rule-strong` border.
The whole row (box, label, description) is one `<label>`: the hit target,
at least `hit` (44) tall.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | node | — | The accessible name. |
| `description` | node | — | Second line; the accessible description. |
| `checked` / `defaultChecked` | boolean | — | Controlled / uncontrolled. |
| `onCheckedChange` | `(checked: boolean) => void` | — | |
| `indeterminate` | boolean | `false` | Shows a dash, announced as "mixed". |
| `disabled`, `readOnly`, `required`, `name`, `value` | | | `value` is submitted when ticked. |
| `className` | string | — | Layout only, on the row. |

## States

| State | Box | Mark |
|---|---|---|
| unchecked | `paper-card`, border `rule-strong` | — |
| hover | border `accent` | — |
| checked | `accent` fill and border | check in `on-accent` |
| indeterminate | `accent` fill and border | dash in `on-accent` |
| disabled | `paper-shade`, border `rule` (checked: `rule-strong` fill); text at 45 % | |
| focus | the shared focus ring (ink + pollen halo) around the whole row, keyboard only | |

## Accessibility

- `role="checkbox"` with `aria-checked` (`true` / `false` / `mixed`), plus a
  hidden native input for forms. Space toggles.
- Named by the label only; the description is linked with `aria-describedby`.
- The box border is `rule-strong`, 3:1 against the page (WCAG 1.4.11).

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `accent`, `on-accent`,
`ink`, `ink-faint`, `focus`; `icon`, `icon-sm`, `hit`; `text-body`,
`text-small`; `radius-sm`; `duration-fast`, `ease-standard`.
