# ColorPicker

Pick a colour for a class, a tag or a label: presets from the palette first, a
free colour second. React `ColorPicker` ↔ Flutter `ThColorPicker`.

## Anatomy

```
Màu của lớp                                       text-label
(●) (●) (●) (●) (●) (●) (●) (●)                   preset swatches: 32 drawn, 44 hit, radius pill
                                                  the picked one: check mark + a 2 px ring
Màu khác  [■] [#2C6B66      ]                     free colour: swatch preview + hex TextField (sm)
Hint — or the error in its place
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Names the group; `hideLabel` keeps the name only. |
| `value` / `defaultValue` | string \| null | — | `#rrggbb`, lower case. `null` = none. |
| `onValueChange` | `(value: string) => void` | — | |
| `presets` | `{ value, label }[]` | `colorPresets` | Swatches; `label` is the colour's name ("Xanh lá"), read by screen readers and shown as a tooltip. |
| `allowCustom` | boolean | `true` | Show the free colour row. |
| `customLabel` | string | strings `customColor` | "Màu khác". |
| `hint`, `error`, `disabled`, `name` | | | |

`colorPresets` (Flutter `ThColorPicker.palette`: a static cannot share the `presets` parameter's name) are the palette's own
colours, light-scheme values, so a stored colour means the same on every
surface: `accent` (Xanh ngọc), `accent-strong` (Xanh rêu), `leaf` (Xanh lá),
`success` (Xanh lục), `pollen` (Vàng), `brand.gold` (Vàng nghệ), `warning`
(Nâu), `danger` (Đỏ), `ink-soft` (Xám). They are read from tokens, never
written as hex in the component.

Free colour: on the web a native `<input type="color">` swatch (the
platform picker) beside a hex TextField; on Flutter a hex ThTextField with a
preview swatch. Typing a valid `#rgb` / `#rrggbb` (the `#` optional) commits
it, normalised to `#rrggbb`.

Flutter: `ThColorPicker(label:, value: Color?, onChanged:, presets:
[ThColorPreset(color, label)], allowCustom:, customLabel:, hideLabel:, hint:,
error:)`; `onChanged` null → disabled. Platform idiom: the value is a
`Color`; `ThColorPicker.toHex` / `fromHex` convert.

## States

| State | Swatch |
|---|---|
| default | the colour, a 1 px `rule-strong` edge (pale colours stay visible) |
| hover | scale 1.1 |
| selected | a check in `on-accent` or `ink` (whichever contrasts more), and a 2 px `ink` ring outside a 2 px gap of the surface |
| focus | the shared focus ring, keyboard only |
| disabled | 45 % |

## Accessibility

- The presets are a `radiogroup` named by the label; each swatch is a radio
  named by its colour name. Arrows move and pick.
- The hex field is a TextField labelled by strings `hexColor`
  ("Mã màu"); an invalid hex shows the field's error ("Mã màu chưa đúng",
  strings `invalidColor`) and keeps the last valid value.
- The selected state is a check mark and a ring, not colour alone.

## Tokens used

The colour tokens listed above for the presets; `rule-strong`, `ink`,
`on-accent`, `paper`, `focus`; `hit`, `space-unit`; `text-label`,
`text-small`; `radius-pill`; `duration-fast`.
