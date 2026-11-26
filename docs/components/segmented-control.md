# SegmentedControl

Switches between views of the same content. React `SegmentedControl` ↔ Flutter `ThSegmentedControl`.

## Anatomy

A `paper-shade` track (radius `md`, 1 unit of padding) holding 2–5 segments;
the selected one is a `paper-card` pill with `elev-1`.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `options` | `{ value, label, disabled? }[]` | — | 2–5. |
| `label` | string | — | Accessible name of the group ("Xem theo"). |
| `size` | `sm` · `md` | `md` | Track height `control-sm` / `control-md`; `sm` pads its hit area to 44. |
| `value` / `defaultValue` | string | first option | |
| `onValueChange` | `(value) => void` | — | |
| `disabled` | boolean | `false` | |
| `expand` | boolean | `false` | Fill the width; segments share it equally. |
| `className` | string | — | Layout only. |

## States

- **selected**: `paper-card`, `ink`, `elev-1`.
- **unselected**: transparent, `ink-soft`; hover `ink`.
- **disabled**: 45 %, not-allowed cursor.
- **focus**: the shared focus ring (ink + pollen halo) on the focused segment, keyboard only.

## Accessibility

- Radio-group semantics (`role="radiogroup"` / `role="radio"`): Tab enters on
  the selected segment, arrows move and select.
- It changes a view, not a setting; for a setting use RadioGroup or Switch.

## Tokens used

`paper-shade`, `paper-card`, `ink`, `ink-soft`, `focus`; `control-sm`,
`control-md`; `text-label`, `text-small`; `radius-md`, `radius-sm`; `elev-1`;
`duration-fast`, `ease-standard`.
