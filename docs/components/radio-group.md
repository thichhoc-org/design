# RadioGroup

Pick one of a few options. React `RadioGroup` (Base UI `RadioGroup` + `Radio`) ↔ Flutter `ThRadioGroup`; the `cards` layout is the `RadioCard` look, the `buttons` layout Ant's `Radio.Button`.

## Anatomy

```
Question                               text-label
( ) Option label                       list: plain rows
    Description
┌─────────────────────────────────┐
│ (●) Option label                │    cards: bordered tiles, radius lg
│     Description                 │
└─────────────────────────────────┘
┌───────┬───────┬───────┐
│ Ngày  │ Tuần  │ Tháng │              buttons: joined outlined buttons, the picked one filled accent
└───────┴───────┴───────┘
Error                                  text-small, danger
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | The question; names the group. |
| `options` | `{ value, label, description?, disabled? }[]` | — | |
| `layout` | `list` · `cards` · `buttons` | `list` | `cards` for choices with consequences (a plan, a payment method). `buttons`: a row of joined buttons for 2–5 short options inside a form (a filter, a period); descriptions are not shown. The issue calls this `variant=buttons`; it is a `layout` value because the prop already existed. |
| `size` | `sm` · `md` | `md` | `buttons` only: height `control-sm` / `control-md`; `sm` keeps a 44 hit area. |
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

Buttons layout: each button `paper-card` with a `rule-strong` border, text
`ink-soft` `text-label`; hover `paper-shade`; selected `accent` fill,
`on-accent` text, `accent` border; disabled 45 %. Neighbours share their
border; only the outer corners are rounded (`radius-md`).
| focus | the shared focus ring (ink + pollen halo) around the row / card, keyboard only | |

## Accessibility

- `role="radiogroup"` named by the question; each option is `role="radio"`
  named by its label, described by its description.
- Tab enters on the chosen option (or the first); arrow keys move and choose,
  skipping disabled options.
- In the buttons layout each button is still a `role="radio"`; the selected
  one is also bold, so the choice is not told by colour alone.
- Text on a selected card is `ink` / `ink-soft` on `accent-soft` — both pairs
  are in `contrast.pairs`.

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `accent`, `accent-soft`,
`ink`, `ink-soft`, `on-accent`, `danger`, `focus`; `icon`, `hit`, `control-sm`, `control-md`; `text-label`,
`text-body`, `text-small`; `radius-md`, `radius-lg`, `radius-pill`; `duration-fast`,
`ease-standard`.
