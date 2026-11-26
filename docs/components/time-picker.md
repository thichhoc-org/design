# TimePicker · TimeRangePicker

A labelled field for a time of day, 24-hour, typed or picked from a list of
slots. React `TimePicker` / `TimeRangePicker` ↔ Flutter `ThTimePicker` /
`ThTimeRangePicker`.

## Anatomy

```
Giờ vào lớp
┌──────────────────────┐
│ 07:30            [◷] │      FieldFrame; typed hh:mm
└──────────────────────┘
┌──────────────────────┐
│ 07:00                │      popup: one list of slots every `step` minutes
│ 07:15                │      between `min` and `max`; rows hit tall;
│ 07:30            ✓   │      the chosen one accent + check, scrolled into view
│ 07:45                │
└──────────────────────┘
```

A range is two fields side by side in one labelled group ("Từ" / "Đến",
strings `rangeStart` / `rangeEnd`); the end list only offers slots after
the start.

## Props — TimePicker

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `disabled`, `readOnly`, `required`, `name` | | | Field props. |
| `value` / `defaultValue` | `string \| null` | — | `"HH:mm"`, 24-hour, zero-padded (the format of `<input type="time">`). The same string type on both platforms. |
| `onValueChange` | `(value: string \| null) => void` | — | Flutter `onChanged: ValueChanged<String?>?` (null → disabled). |
| `step` | number (minutes) | `15` | Slot spacing of the list. Typing accepts any minute. |
| `min`, `max` | `"HH:mm"` | `"00:00"`, `"23:59"` | Bounds of the list and of typing. |
| `placeholder` | string | strings `timePlaceholder` | |
| `clearable` | boolean | `true` | |
| `native` | `"auto"` · boolean | `"auto"` | Web: `<input type="time" step>` on a coarse pointer. Flutter: the list is always the menu. |

## Props — TimeRangePicker

As TimePicker with `value` / `defaultValue` `TimeRange = readonly [string |
null, string | null]` (Flutter `ThTimeRange(start, end)`), `onValueChange`
on every change of either end. An end before the start is an error the
component shows itself (strings `invalidTime`).

## Typed input

Accepts `7:30`, `07:30`, `0730`, `7h30`, `7g30`, `7` (→ 07:00). Commits on
Enter / blur; invalid or out-of-bounds text keeps the text and shows strings
`invalidTime`. Helpers: web `parseTime(text)`, Flutter `ThDates.parseTime`.

## Accessibility

- The input is a `combobox` (`aria-expanded`, `aria-controls`) with a
  `listbox` of `option`s; ↓ opens, ↑ ↓ move, Enter picks, Esc closes.
- The clock button is named strings `chooseTime`.
- Flutter: options are buttons marked `selected`; keyboard as Select.

## Tokens used

As Select: `paper-card`, `paper-shade`, `accent`, `rule`, `rule-strong`;
`hit`; `radius-md`, `radius-sm`; `elev-2`.
