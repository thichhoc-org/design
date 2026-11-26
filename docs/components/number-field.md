# NumberField

A number input with − / + steppers, bounds and Vietnamese number formatting.
React `NumberField` (Base UI `NumberField`) ↔ Flutter `ThNumberField`.

## Anatomy

```
Học phí                                        text-label
┌───┬──────────────────────────────┬───┐
│ − │ 1.500.000                  đ │ + │      steppers: 44 hit, inside the frame
└───┴──────────────────────────────┴───┘
Hint — or the error in its place
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `prefix`, `suffix` | | | As TextField. |
| `value` / `defaultValue` | number \| null | — | `null` = empty. |
| `onValueChange` | `(value: number \| null) => void` | — | On every valid edit and every step. |
| `min` / `max` | number | — | Steps never leave the range; typed values are clamped when the field loses focus. The steppers disable at the bounds. |
| `step` | number | `1` | ↑ / ↓ and the steppers. |
| `largeStep` | number | `step × 10` | Page Up / Page Down (web: also Shift + ↑ / ↓). |
| `decimals` | number | `0` | Most fraction digits shown and kept. |
| `currency` | boolean | `false` | Vietnamese đồng: suffix `đ`, `decimals` 0. |
| `stepper` | boolean | `true` | Show the − / + buttons. |
| `incrementLabel` / `decrementLabel` | string | strings `increment` / `decrement` | The steppers' accessible names. |
| `disabled`, `readOnly`, `required`, `name`, `placeholder` | | | |

Flutter: `ThNumberField(label:, value:, onChanged:, min:, max:, step:,
largeStep:, decimals:, currency:, stepper:, incrementLabel:,
decrementLabel:, …)` plus `hideLabel`, `hint`, `error`, `size`, `variant`,
`prefix`, `suffix`, `enabled`, `readOnly`, `placeholder`.

## Formatting

The number is shown grouped in the theme's locale: `vi` → `1.000.000` and a
decimal comma (`2,5`); `en` → `1,000,000` and `2.5`. Typing accepts either
separator style as long as it is unambiguous; the text is reformatted when the
field loses focus. React uses `Intl.NumberFormat` (`vi-VN` / `en-US`); Flutter
the same rules in `ThNumberFormat` (`format`, `parse`), so both render the
same characters.

## States

As TextField. Steppers: ghost icon buttons (`ink-soft`, hover `paper-shade`),
disabled at a bound (45 %).

## Accessibility

- Web: the input is Base UI's `role="textbox"` with `inputMode="decimal"`
  (`numeric` when `decimals` is 0); ↑ / ↓ / Page Up / Page Down step
  (Home / End go to `min` / `max` on the web; on Flutter they keep moving the
  caret). Flutter: a text field whose semantics also offer increase / decrease
  actions with the next values; while typing it reports the parsed value and
  clamps / rounds it when the field loses focus.
- The steppers are buttons named "Tăng" / "Giảm", out of the Tab order (the
  arrow keys do the same), with a 44 hit area.
- The currency suffix is read with the value: the input's description holds
  the unit ("đồng" for `currency`).

## Tokens used

TextField's, plus `paper-shade`, `ink-soft`; `radius-sm`.
