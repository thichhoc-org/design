# CodeInput

A one-time code split into cells (sign-in OTP, a class's attendance code).
React `CodeInput` ↔ Flutter `ThCodeInput`. Ported from thichhoc-class
(`packages/ui/src/code-input.tsx`, `apps/mobile/lib/ui/code_input.dart`).

## Anatomy

```
Mã xác nhận                                   text-label (hideLabel to drop it)
┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐
│ 7│ │ 3│ │ 9│ │  │ │  │ │  │                 cells: control-md wide × control-lg tall, radius md
└──┘ └──┘ └──┘ └──┘ └──┘ └──┘                 text-h3, tabular figures
Hint — or the error in its place
```

One real input lies transparent over the drawn cells: typing fills the next
cell, Backspace empties the last one, pasting a whole code ("739 204",
"739-204") anywhere fills the row, and the phone's one-time-code suggestion
works. The caret always sits at the end.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible above the cells and the accessible name. |
| `hideLabel` | boolean | `false` | Name only (the screen's title already says what the code is). |
| `length` | number | `6` | Number of cells. |
| `value` / `defaultValue` | string | — | Digits only. |
| `onValueChange` | `(value: string) => void` | — | With the normalised value (`normalizeCode`). |
| `onComplete` | `(value: string) => void` | — | Once all `length` digits are in (typed or pasted), e.g. to submit. |
| `hint`, `error` | | | As TextField; the error turns every cell's border `danger`. |
| `disabled`, `autoFocus`, `name` | | | |

`normalizeCode(input, length)` keeps the digits and cuts to `length`
(Flutter `ThCodeInput.normalize`).

Flutter: `ThCodeInput(label:, hideLabel:, length:, controller:,
onChanged:, onCompleted:, hint:, error:, enabled:, autofocus:)`.

## States

| State | Cell |
|---|---|
| empty | `paper-card`, border `rule-strong` |
| filled | border `accent`, digit `accent` |
| current (focused, next to fill) | border `accent` and the focus ring on that cell |
| error | border `danger`, digits `ink` |
| disabled | `paper-shade`, border `rule`, digits `ink-faint` |

## Accessibility

- One text input named by the label, `inputMode="numeric"`,
  `autoComplete="one-time-code"` (Flutter: number keyboard,
  `AutofillHints.oneTimeCode`). The cells are decoration (`aria-hidden`).
- The error is the input's description and is announced.

## Tokens used

`paper-card`, `paper-shade`, `ink`, `ink-faint`, `rule`, `rule-strong`,
`accent`, `danger`, `focus`; `control-md`, `control-lg`; `text-h3`,
`text-label`, `text-small`; `radius-md`; `duration-fast`.
