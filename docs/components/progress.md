# Progress

How far a task is: a line, a circle or a dashboard gauge, determinate or
not. React `Progress` (Base UI `Progress`) ↔ Flutter `ThProgress`.

## Anatomy

```
line       ████████████░░░░░░░░  45%        track rule, fill in the status colour
steps      ███ ███ ███ ░░░ ░░░   60%        segments one unit apart
circle        ◜ 45% ◝                       stroke ≈ 1/10 of the diameter
dashboard     ◜ 45% ◝  (gap at the bottom)  a 270° arc
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | number \| null | — | 0…`max`. `null` / left out: **indeterminate**. Same scale on both platforms (not 0–1 in Flutter). |
| `max` | number | 100 | |
| `type` | `line` · `circle` · `dashboard` | `line` | |
| `size` | `sm` · `md` · `lg` | `md` | line height 1 · 2 · 3 units; circle diameter 10 · 20 · 30 units (40 · 80 · 120). |
| `status` | `normal` · `success` · `warning` · `danger` | `normal` | Fill `accent` · `success` · `warning` · `danger`. `success` and `danger` show a circle-check / circle-x instead of the value (line: `icon-sm`; circle: `icon-sm` · `icon-lg` · 10 units). |
| `steps` | number | — | Line only: that many segments, filled by `round(value / max × steps)`. |
| `label` | string | locale "Tiến độ" | Accessible name. Say what is progressing ("Tải tệp lên"). |
| `showValue` | boolean | `true` | The value text (end of a line, centre of a circle). Not shown when indeterminate. |
| `valueText` | string | `"45%"` | Replaces the text (and the status icon), and is read as `aria-valuetext` ("3/5 bài"). Line text is `small` (`label` at lg); circle text `caption` · `label` · `title`. |

## States

Determinate: the fill animates to a new value (`duration-base`,
`ease-standard`). Indeterminate: a 40 % bar slides across the line / a
quarter arc turns (`duration-slow × 5`, `× 2.5`); under reduced motion it
rests still.

## Accessibility

`role="progressbar"` with `aria-valuemin/max/now` and `aria-valuetext`;
indeterminate leaves out `aria-valuenow`. Flutter: `Semantics(label, value)`.
The track is `rule` (`paper-shade` disappears on `paper` in dark); the fill stands ≥ 3:1 against it in both schemes (WCAG 1.4.11).

## Tokens used

`rule`, `accent`, `success`, `warning`, `danger`, `ink`,
`ink-soft`; `space-unit`, `icon-sm`, `icon-lg`; `text-caption`, `text-label`,
`text-title`; `radius-pill`; `duration-base`, `duration-slow`,
`ease-standard`.

## Static pages

`@thichhoc-org/css`: `<progress class="th-progress" value="45" max="100">` with
`th-progress--success` · `--warning` · `--danger`; no value = indeterminate.
