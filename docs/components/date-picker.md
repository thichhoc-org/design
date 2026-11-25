# DatePicker · DateRangePicker

A labelled field that picks a date, week, month, quarter or year from a
calendar popup, or a range of them. React `DatePicker` / `DateRangePicker`
↔ Flutter `ThDatePicker` / `ThDateRangePicker`. The popup is built on the
**shared calendar grid** that [Calendar](calendar.md) also uses.

Dates are written `dd/mm/yyyy` and **weeks start on Monday**, in both
locales (the app serves Vietnam). Week numbers are ISO 8601.

## Anatomy

```
Ngày sinh                                     text-label
┌────────────────────────────────────┐
│ 26/11/2026                     [▦] │        FieldFrame; typed dd/mm/yyyy (type="date", not a range)
└────────────────────────────────────┘        other types and ranges: the field is a button showing the value
┌──────────────────────────────────────────┐
│ Chọn nhanh │ ‹   Tháng 11, 2026   ›       │  popup: paper-card, rule border, elevation 2, radius md
│ Hôm nay    │ T2 T3 T4 T5 T6 T7 CN         │  presets column (only with `presets`)
│ 7 ngày qua │                    1         │  cells: hit × hit (44); today ringed in accent;
│ 30 ngày qua│  2  3  4  5  6  7  8         │  selected: accent fill, on-accent text;
│ Tháng này  │ …                            │  in range: accent-soft band; outside month: ink-faint
└──────────────────────────────────────────┘
```

The header title is a button that steps up a level: days → months → years
(a 12-year page). Picking a month steps back down (in `type="date"`).

| `type` | Grid | Value (web `Date` / Flutter `DateTime`) | Shown as (strings) |
|---|---|---|---|
| `date` | days | that day | `26/11/2026` |
| `week` | days + week-number column; a hovered / picked week is one band | its Monday | `weekValue` "Tuần 48, 2026" |
| `month` | months (3 × 4) | the 1st of the month | `11/2026` |
| `quarter` | quarters (1 × 4: Q1 … Q4) | the 1st of its first month | `quarterValue` "Quý 4/2026" |
| `year` | years (3 × 4) | 1 January | `2026` |

Every value is a local date at 00:00 (no time, no time zone).

## Props — DatePicker

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label`, `hideLabel`, `hint`, `error`, `size`, `variant`, `disabled`, `readOnly`, `required`, `name` | | | Field props of Data entry I. `name` submits `yyyy-mm-dd` in a hidden input. |
| `type` | `date` · `week` · `month` · `quarter` · `year` | `date` | Flutter `ThDatePickerType`. |
| `value` / `defaultValue` | `Date \| null` | — | Normalised to the start of its unit (a week value is its Monday). |
| `onValueChange` | `(value: Date \| null) => void` | — | Flutter `onChanged: ValueChanged<DateTime?>?` (null → disabled). |
| `min`, `max` | `Date` | — | Days outside are disabled; the header arrows stop at them. |
| `isDateDisabled` | `(date) => boolean` | — | E.g. Sundays. A disabled day cannot be picked or typed. |
| `presets` | `(DatePresetKey \| DatePreset)[]` | — | A column of quick picks. Keys: `today`, `yesterday` (single); ranges add `last7Days` (today − 6 → today), `last30Days`, `thisWeek` (Monday → today), `thisMonth` (the 1st → today). Custom: `{ label, value }`. Keys resolve against today when the popup opens; labels come from strings. |
| `placeholder` | string | strings `datePlaceholder` for typed dates | |
| `clearable` | boolean | `true` | A clear button while there is a value. |
| `native` | `"auto"` · boolean | `"auto"` | Web: on a coarse pointer (phones) a single `date` / `week` / `month` picker without presets uses the browser's own `<input type="date|week|month">`. Flutter: below the `sm` breakpoint the calendar opens in a bottom [Sheet](sheet.md) instead of an anchored popup; Flutter's `native` is a `bool` (default `true`), `false` keeps the popup. |
| `className` | string | — | Layout only. |

Flutter: `ThDatePicker({required label, required value, required onChanged,
type, min, max, isDateDisabled, presets: List<ThDatePreset>?, placeholder,
clearable, native, hideLabel, hint, error, size, variant, readOnly})`.
Presets: `ThDatePreset.today`, `.yesterday`, `.last7Days`, `.last30Days`,
`.thisWeek`, `.thisMonth` (static consts, labelled from strings) or
`ThDatePreset(label:, value:)` / `ThDatePreset.range(label:, start:, end:)`.

## Props — DateRangePicker

As DatePicker, except:

| Prop | Type | Notes |
|---|---|---|
| `value` / `defaultValue` | `DateRange = readonly [Date \| null, Date \| null]` | Flutter `ThDateRange(start, end)`. |
| `onValueChange` | `(range: DateRange) => void` | Called once both ends are picked (or on clear / a preset). |

The field shows `01/11/2026 – 26/11/2026` and is a button (no typing).
Picking: the first click sets the start, the second the end (swapped if
earlier); while one end is set, hovering shows the band. The two ends are
announced with strings `rangeStart` / `rangeEnd`.

## Typed input (type `date`, single)

Typing accepts `d/m/yyyy`, `dd/mm/yyyy`, `dd-mm-yyyy`, `dd.mm.yyyy` and
`ddmmyyyy`. It commits on Enter or blur: a valid date becomes the value and
is reformatted; anything else keeps the text and shows strings
`invalidDate` (or `dateUnavailable` outside `min` / `max`) as the error
until it is fixed. An empty field commits `null`.

Shared helpers (the same on both sides, with the same tests):
web `formatDate(date, type?, strings?)`, `parseDate(text)`, `isoWeek(date)`;
Flutter `ThDates.format`, `ThDates.parse`, `ThDates.isoWeek`.

## States

Field: as TextField (focus, open = accent border, error, read-only,
disabled). Cells: hover `paper-shade`; today a 1 px `accent` ring; selected
`accent` / `on-accent`; range ends selected, between them `accent-soft`;
outside the month `ink-faint`; disabled 45 % and struck through for
screen readers ("unavailable").

## Accessibility

- The grid is `role="grid"` labelled by the header title; rows are `row`,
  day buttons are `gridcell`s named by strings `dateLabel` ("Thứ Năm, ngày
  26 tháng 11 năm 2026") with `aria-selected`, `aria-current="date"` on
  today, `aria-disabled`.
- Keyboard: ← → a day, ↑ ↓ a week, PageUp / PageDown a month (with Shift a
  year), Home / End the week's start / end, Enter / Space pick, Esc closes and
  returns focus to the field. Month / quarter / year grids: arrows move,
  Enter picks. The focused cell is the only one in the Tab order.
- The calendar button is named strings `openCalendar`; header arrows
  `previousMonth` / `nextMonth` (`previousYear` …, `previousYears` …).
- Flutter: cells are buttons with the same labels and `selected`; arrows
  move focus through the grid with a hardware keyboard.

## Tokens used

TextField's, plus `paper-card`, `paper-shade`, `accent`, `on-accent`,
`accent-soft`, `ink-faint`, `rule`; `hit`; `radius-md`, `radius-sm`;
`elev-2`; `text-small`, `text-label`, `text-body`; `duration-fast`.
