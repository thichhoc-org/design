# Switch

An on/off switch for a setting that applies immediately. React `Switch` (Base UI `Switch`) ↔ Flutter `ThSwitch`.

## Anatomy

```
Label                                ( ●)
Description
```

Text on the start side, the switch on the end; the whole row is one `<label>`
and the hit target (at least `hit` tall). Track 44 × 24 (`radius-pill`), thumb 20.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | node | — | The accessible name. |
| `description` | node | — | Second line; the accessible description. |
| `checked` / `defaultChecked` | boolean | — | |
| `onCheckedChange` | `(checked: boolean) => void` | — | Apply the setting here; there is no Save step. |
| `disabled`, `readOnly`, `name` | | | |
| `className` | string | — | Layout only, on the row. |

## States

| State | Track | Thumb |
|---|---|---|
| off | `rule-strong` | `paper-card`, `elev-1` |
| on | `accent` | `on-accent`, slid to the end |
| disabled | 45 % (text too) | |
| focus | the shared focus ring (ink + pollen halo) around the row, keyboard only | |

The thumb slides on `duration-fast`, `ease-standard` (0 ms under reduced motion).

## Accessibility

- `role="switch"` with `aria-checked`; Space and Enter flip it.
- Use a Switch only for a setting that takes effect at once. A choice that is
  saved later is a Checkbox.
- The off track (`rule-strong`) passes 3:1 against the page.

## Tokens used

`rule-strong`, `accent`, `on-accent`, `paper-card`, `ink`, `ink-faint`,
`focus`; `hit`; `text-body`, `text-small`; `radius-pill`; `elev-1`;
`duration-fast`, `ease-standard`.
