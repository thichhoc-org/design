# Calendar

A month or year of days with events in the cells — class schedules, exam
dates. React `Calendar` ↔ Flutter `ThCalendar`. Display, not a field: to
*pick* a date use [DatePicker](date-picker.md). Both share the calendar grid
(Monday first, `dd/mm/yyyy`, the same strings and keyboard).

## Anatomy

```
‹  Tháng 11, 2026  ›   [Hôm nay]          [Tháng | Năm]     header: arrows, title, today, view switch
┌────┬────┬────┬────┬────┬────┬────┐
│ T2 │ T3 │ T4 │ T5 │ T6 │ T7 │ CN │                        weekday heads: text-small ink-faint
├────┼────┼────┼────┼────┼────┼────┤
│ 2  │ 3  │ 4  │ 5  │ 6  │ 7  │ 8  │                        cell: day number (today: accent disc)
│Toán│    │Văn │    │    │    │    │                        events: small pills, tone soft colours
│+2  │    │    │    │    │    │    │                        "+2 nữa" beyond `maxEvents`
└────┴────┴────┴────┴────┴────┴────┘
```

Year view: 12 month tiles (3 × 4, 2 × 6 on phones) with the month name and
strings `eventCount`; a tile opens that month.

Below the `sm` breakpoint (or in a container that narrow) cells show up to
three dots instead of event titles; a picked day lists its events under the
grid.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | string | the header title | Accessible name of the grid. |
| `events` | `CalendarEvent[]` | `[]` | `{ id, date: Date, title: string, tone?: neutral · accent · success · warning · danger }`. Flutter `ThCalendarEvent`. |
| `value` / `defaultValue` | `Date \| null` | — | The picked day. |
| `onValueChange` | `(date: Date) => void` | — | A day was activated. Flutter `onChanged`. |
| `month` / `defaultMonth` | `Date` | this month | The month shown (any date in it). |
| `onMonthChange` | `(month: Date) => void` | — | Arrows, today, a year tile. Fetch that month's events here. |
| `view` / `defaultView` | `month` · `year` | `month` | Flutter `ThCalendarView`. |
| `onViewChange` | `(view) => void` | — | |
| `maxEvents` | number | `3` | Titles per cell before "+n nữa". |
| `onEventClick` | `(event) => void` | — | Events become buttons. Flutter `onEventPressed`. |
| `renderCell` | `(date) => ReactNode` | — | Extra content at the end of a cell (Flutter `cellBuilder`). |
| `isDateDisabled`, `min`, `max` | | — | As DatePicker. |

## Accessibility

`role="grid"` labelled by `label`; each day is a `gridcell` button named by
strings `dateLabel` plus its event count (`eventCount`); keyboard as the
date picker grid (arrows, PageUp / PageDown, Home / End, Enter). Event pills
are links only when `onEventClick` is set. Tones are never the only cue:
every event has its title.

## Tokens used

`paper-card`, `paper`, `paper-shade`, `rule`, `ink`, `ink-soft`,
`ink-faint`, `accent`, `on-accent`, `accent-soft`, `success-soft`,
`warning-soft`, `danger-soft` (ink on them, as soft Badges); `radius-sm`, `radius-lg`;
`text-small`, `text-caption`, `text-label`, `text-h3`; `hit`.

`@thichhoc-org/css`: `.th-calendar` — a static `<table>` month for a page
(schedules in a blog post), today with `aria-current="date"`.
