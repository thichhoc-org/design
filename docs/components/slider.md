# Slider

Pick a number, or a range, by dragging along a track.
React `Slider` (Base UI `Slider`) ↔ Flutter `ThSlider` / `ThSlider.range`.

## Anatomy

```
Âm lượng                                       42      label + current value (text-label / text-small)
       ┌──┐
       │42│                                            value bubble while dragging or focused (tooltip)
━━━━━━━━●──────────────────────────────                track 4 tall, radius pill; fill accent; thumb 20
|       |       |       |       |                      marks
0      25      50      75     100                      mark labels, text-caption
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | — | Visible and the accessible name; `hideLabel` keeps the name only. |
| `value` / `defaultValue` | number \| `[number, number]` | — | A pair makes a range with two thumbs. |
| `onValueChange` | `(value) => void` | — | While dragging. |
| `onValueCommitted` | `(value) => void` | — | On release / key up (save here). |
| `min` / `max` | number | `0` / `100` | |
| `step` | number | `1` | |
| `largeStep` | number | `step × 10` | Page Up / Page Down. |
| `marks` | `number[]` \| `{ value, label? }[]` | — | Ticks on the track; a label is written under it. |
| `showValue` | `auto` · `always` · `never` | `auto` | The value bubble over the thumb: while dragging / focused, always, or never. |
| `format` | `(value: number) => string` | locale number | Text of the bubble, the header value and `aria-valuetext` (e.g. `v => v + " %"`). |
| `orientation` | `horizontal` · `vertical` | `horizontal` | Vertical needs a height from the layout (default 160 = 40 units). |
| `hint`, `error`, `disabled`, `name` | | | |

Flutter: `ThSlider(label:, value: double, onChanged:, onChangeEnd:,
min:, max:, step:, largeStep:, marks: [ThSliderMark(value, label:)],
showValue: ThSliderValue.auto/always/never, format:, axis: Axis, length:
(vertical height, default 160), hideLabel:,
hint:, error:)` and `ThSlider.range(values: (double, double), …)`;
`onChanged` null → disabled. Platform idiom: the callback names
(`onChangeEnd`) and `axis` instead of `orientation`.

## States

| State | Track / thumb |
|---|---|
| default | track `rule`, fill `accent`, thumb `paper-card` with a 2 px `accent` border and elevation 1 |
| hover / drag | thumb border `accent-strong`; the bubble shows (`auto`) |
| focus | the shared focus ring around the thumb, keyboard only; the bubble shows (`auto`) |
| disabled | fill and thumb border `rule-strong`, 45 % |
| error | the error under the slider, announced |

The bubble: `ink` background, `paper` text, `text-caption`, radius `sm`.

## Accessibility

- Each thumb is `role="slider"` (Flutter: an adjustable node) named by the
  label — in a range, "{label} — từ" / "{label} — đến" (strings `rangeStart`,
  `rangeEnd`) — with `aria-valuetext` from `format`.
- Keys: ← ↓ / → ↑ step, Page Up / Page Down large step, Home / End to the
  bounds. Range thumbs cannot cross.
- The thumb's hit area is 44 even though it is drawn at 20.

## Tokens used

`rule`, `rule-strong`, `accent`, `accent-strong`, `paper-card`, `ink`,
`paper`, `ink-faint`, `focus`; `elevation-1`; `icon`, `hit`; `text-label`,
`text-small`, `text-caption`; `radius-pill`, `radius-sm`; `duration-fast`.
