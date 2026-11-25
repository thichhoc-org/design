# PasswordField

A TextField for a password, with a show / hide toggle and an optional
strength meter. React `PasswordField` ↔ Flutter `ThPasswordField`.

## Anatomy

```
Mật khẩu                                    text-label
┌──────────────────────────────────┬─────┐
│ ••••••••••                        │ 👁  │   toggle: a 44 button inside the frame
└──────────────────────────────────┴─────┘
▰▰▰▱  Khá                                    meter (4 segments) + level, text-small
Hint — or the error in its place
```

## Props

Everything TextField takes except `type`, `multiline`, `rows`, `autosize`,
`maxRows`, `suffix` and `clearable` (the toggle owns the end of the frame), plus:

| Prop | Type | Default | Notes |
|---|---|---|---|
| `showStrength` | boolean | `false` | Draw the meter under the field once something is typed. For new passwords only, never on a sign-in form. |
| `measure` | `(value: string) => PasswordStrength` | `passwordStrength` | Replace the built-in scoring (e.g. a server rule). |
| `visible` / `defaultVisible` | boolean | `false` | Controlled / uncontrolled reveal. |
| `onVisibleChange` | `(visible: boolean) => void` | — | |
| `showPasswordLabel` / `hidePasswordLabel` | string | strings `showPassword` / `hidePassword` | The toggle's accessible name in each state. |

`PasswordStrength` = `weak` · `fair` · `good` · `strong` (enum
`ThPasswordStrength` in Flutter). The built-in `passwordStrength(value)`
(Flutter `ThPasswordStrength.of(value)`): fewer than 8 characters is `weak`;
otherwise one point each for 12 and 16 characters, plus one per kind beyond
the first (lower case, upper case, digits, symbols — accented letters are
letters): 0–1 `weak`, 2 `fair`, 3 `good`, 4+ `strong`.

Flutter: `ThPasswordField(label:, showStrength:, measure:, visible:,
onVisibleChanged:, showPasswordLabel:, hidePasswordLabel:, …)` plus the
ThTextField parameters that apply.

## States

As TextField. The meter fills 1–4 segments: `weak` `danger`, `fair` `warning`,
`good` and `strong` `success`; empty segments `rule`. The level word is
written next to it in the same colour, so the level is never told by colour
alone.

## Accessibility

- The toggle is a button named for what it will do — "Hiện mật khẩu", then
  "Ẩn mật khẩu" (no `aria-pressed` on top of a changing name). A pointer
  press does not take the focus away from the input.
- Revealing switches the input to plain text and back; autocomplete and the
  password manager keep working (`autoComplete="current-password"` by
  default, `new-password` when `showStrength`).
- The meter is plain text for assistive tech — "Độ mạnh mật khẩu: Khá"
  (strings `passwordStrength` and the level word) — in a polite live region,
  so the level is announced when it changes; the bar itself is decoration.

## Tokens used

TextField's, plus `danger`, `warning`, `success`, `rule`; `radius-pill`.
