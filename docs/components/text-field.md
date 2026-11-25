# TextField

A labelled text input or textarea. React `TextField` (Base UI `Field`) ↔ Flutter `ThTextField`.

## Anatomy

```
Label                                  text-label, ink
┌──────────────────────────────────┐
│ [prefix]  value / placeholder  [suffix] │  control-md tall, radius md
└──────────────────────────────────┘
Hint — or the error in its place       text-small, ink-faint / danger
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible, and the accessible name. |
| `hint` | node | — | Helper text; hidden while there is an error. |
| `error` | string | — | Marks the field invalid; an empty string is no error. |
| `prefix` / `suffix` | node | — | Inside the frame: an icon, a unit ("₫"), a small IconButton. |
| `multiline` | boolean | `false` | A `<textarea>`; resizable vertically. |
| `rows` | number | `3` | Lines shown when `multiline`. |
| `type` | `text` · `email` · `password` · `number` · `tel` | `text` | |
| `value` / `defaultValue` | string | — | Controlled / uncontrolled. |
| `onValueChange` | `(value: string) => void` | — | Every edit. Native `onChange` also works. |
| `disabled`, `readOnly`, `required`, `name`, `placeholder`, … | | | Any `<input>` attribute passes through. |
| `className` | string | — | Layout only, on the wrapper. |

## States

| State | Frame | Text |
|---|---|---|
| default | `paper-card`, border `rule-strong` | `ink`, placeholder `ink-faint` |
| focus | border `accent` and the shared focus ring (ink + pollen halo) around the frame — on any focus, tap or click included (see README, Focus ring) | |
| filled | as default | |
| error | border `danger` | error text `danger` |
| read-only | `paper-shade`, border `rule-strong` | `ink` |
| disabled | `paper-shade`, border `rule` | `ink-faint`, `not-allowed` cursor |

Inside a compact `Space` / `ThSpaceGroup` the frame squares the corners it shares with its neighbours (web: the frame carries `data-th-join`).

## Accessibility

- The label is a real `<label>` tied to the control; clicking it focuses the input.
- The hint, or the error, is the control's accessible description.
- `aria-invalid="true"` while there is an error. The error sits in an
  always-mounted `aria-live="polite"` region, so it is announced when it appears.
- The border (`rule-strong`) passes 3:1 against `paper` and `paper-card` (WCAG 1.4.11).

## Tokens used

`paper-card`, `paper-shade`, `ink`, `ink-faint`, `rule`, `rule-strong`,
`accent`, `danger`, `focus`; `control-md`, `icon`; `text-label`, `text-body`,
`text-small`; `radius-md`; `duration-fast`, `ease-standard`.
