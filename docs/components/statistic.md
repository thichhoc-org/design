# Statistic and Countdown

A number that matters, its name and how it moved: "Học sinh 1.248 ↑ Tăng 12 %
so với tháng trước". React `Statistic` ↔ Flutter `ThStatistic`; the live
countdown is `Countdown` ↔ `ThCountdown`.

## Anatomy

```
Học sinh đang học                      label: small, ink-soft
1.248 người                            value: display face (md: h2, lg: h1), ink, tabular figures;
                                       prefix / suffix: title type, ink-soft
↑ Tăng 12 % so với tháng trước         delta: small; arrow (icon-sm) + word + amount, then the label in ink-faint
```

Numbers are formatted for the locale (`1.248`, `2,5` in `vi`; `1,248`,
`2.5` in `en`) with `decimals` fraction digits; a string value is shown as
is.

**Delta, never colour alone**: an arrow (`arrow-up` / `arrow-down`) *and* a
word — "Tăng" / "Giảm" (strings `increase` / `decrease`) — then the absolute
amount (at most 1 decimal) and `deltaSuffix`. Zero reads "Không đổi" with a
dash glyph. Colour adds to it: `success` when the move is good, `danger`
when bad, `ink-soft` for no change; `positive: "down"` flips which way is
good (late submissions going down).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | node / String | — | |
| `value` | number · string (Flutter `num? value` or `String? valueText`) | — | |
| `decimals` | number | `0` | For numeric values. |
| `prefix` · `suffix` | node / String | — | "đ", "%", "người". |
| `delta` | number | — | Signed. |
| `deltaSuffix` | string | `""` | e.g. "%", " điểm". |
| `deltaLabel` | node / String | — | "so với tháng trước". |
| `positive` | `up` · `down` | `up` | Which direction is good. |
| `size` | `md` · `lg` | `md` | |
| `loading` | boolean | `false` | A skeleton in place of the value. |

### Countdown

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | node / String | — | "Còn lại". |
| `target` | `Date` · ms timestamp (Flutter `DateTime`) | — | |
| `onFinish` | () → void | — | Once, when it reaches zero. |
| `size` | `md` · `lg` | `md` | |

Shows `HH:MM:SS`, or `{n} ngày HH:MM:SS` (strings `days`) when a day or more
is left; stops at `00:00:00`. It ticks once a second.

## Accessibility

The label is read before the value; the arrow is decorative because the
word says the direction. Countdown is `role="timer"` (not live: it would
announce every second); Flutter's node carries the remaining time as its
value.

## Tokens used

`ink`, `ink-soft`, `ink-faint`, `success`, `danger`; `text-small`,
`text-title`, `text-h2`, `text-h1`; `icon-sm`; `space-unit`.

## Static pages

```html
<div class="th-stat">
  <div class="th-stat__label">Học sinh</div>
  <div class="th-stat__value">1.248</div>
  <div class="th-stat__delta th-stat__delta--up">↑ Tăng 12 % so với tháng trước</div>
</div>
```

`th-stat__delta--down` is the danger colour; write the word in the text.
