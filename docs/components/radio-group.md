# RadioGroup

Pick one of a few options. React `RadioGroup` (Base UI `RadioGroup` + `Radio`) ↔ Flutter `ThRadioGroup`; the `cards` layout is the `RadioCard` look.

## Anatomy

```
Question                               text-label
( ) Option label                       list: plain rows
    Description
┌─────────────────────────────────┐
│ (●) Option label                │    cards: bordered tiles, radius lg
│     Description                 │
└─────────────────────────────────┘
Error                                  text-small, danger
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | The question; names the group. |
| `options` | `{ value, label, description?, disabled? }[]` | — | |
| `layout` | `list` · `cards` | `list` | `cards` for choices with consequences (a plan, a payment method). |
| `value` / `defaultValue` | string \| null | — | No default choice when there are two or more real options. |
| `onValueChange` | `(value) => void` | — | |
| `disabled`, `readOnly`, `required`, `name` | | | |
| `error` | string | — | Announced; marks the group invalid. |
| `className` | string | — | Layout only. |

## States

| State | Dot | Card (cards layout) |
|---|---|---|
| unselected | border `rule-strong` on `paper-card` | `paper-card`, border `rule-strong` |
| hover | border `accent` | border `accent` |
| selected | border `accent`, `accent` centre | `accent-soft`, border `accent` |
| disabled | `paper-shade`, border `rule`; text 45 % | not-allowed cursor |
| error | — | border `danger` |
| focus | the shared focus ring (ink + pollen halo) around the row / card, keyboard only | |

## Accessibility

- `role="radiogroup"` named by the question; each option is `role="radio"`
  named by its label, described by its description.
- Tab enters on the chosen option (or the first); arrow keys move and choose,
  skipping disabled options.
- Text on a selected card is `ink` / `ink-soft` on `accent-soft` — both pairs
  are in `contrast.pairs`.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `accent`, `accent-soft`,
`ink`, `ink-soft`, `danger`, `focus`; `icon`, `hit`; `text-label`,
`text-body`, `text-small`; `radius-lg`, `radius-pill`; `duration-fast`,
`ease-standard`.
