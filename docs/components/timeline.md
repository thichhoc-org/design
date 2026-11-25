# Timeline

Events in order: an activity log, a submission's history, a course
schedule. React `Timeline` ↔ Flutter `ThTimeline`.

## Anatomy

```
 ○  08:30 · Hôm nay            time: small ink-faint
 │  Nộp bài tập 3              title: body semibold ink
 │  Trễ 10 phút.               content: small ink-soft
 │
 ●  Đã chấm điểm               (tone success)
 ┆
 ◌  Đang tiếp diễn             pending: spinner dot, dashed rail
```

- Rail: `Th.borderStrong` (2) wide, `rule`, through the dots' centres; it
  stops at the last item (dashed into a pending item).
- Dot: a 3-unit (12) circle, 2-wide border in the tone colour on `paper`
  (hollow); a custom `dot` (an icon) is drawn at `icon-sm` in the tone colour
  on a `paper` disc of `icon` size. Dots sit centred on the first text line.
- Text column starts 3 units after the dot column (dot column `icon` wide);
  6 units between items.
- **alternate** (from `sm`): the rail is centred, items alternate sides —
  even items (0, 2…) on the end side, odd items on the start side with their
  text aligned towards the rail. Below `sm` it falls back to `start`.

| Tone | Dot colour |
|---|---|
| neutral | `rule-strong` |
| accent (default) | `accent` |
| success · warning · danger | the tone |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ title?, content?, time?, tone?, dot? }[]` (Flutter `ThTimelineItem(title:, body:, time:, tone:, dot:)`, `dot` an `IconData`) | — | Web also `key`. |
| `mode` | `start` · `alternate` | `start` | The issue's "left"; logical so it mirrors in RTL. |
| `pending` | boolean · node (Flutter `bool pending` + `pendingLabel`) | `false` | A last item with a spinner: `true` → "Đang tiếp diễn" (strings `pending`). |
| `label` | string | — | Accessible name of the list. |

## Accessibility

Web: an `<ol>` (named `label`) of `<li>`s; dots are decorative, so tone must
also be in the words ("Đã chấm điểm", "Trễ"). The pending item is a
`status`. Flutter: one node per item, read time → title → content.

## Tokens used

`rule`, `rule-strong`, `paper`, `accent`, `success`, `warning`, `danger`,
`ink`, `ink-soft`, `ink-faint`; `icon`, `icon-sm`; `text-body`,
`text-small`; `space-unit`; `breakpoint-sm`.

## Static pages

```html
<ol class="th-timeline">
  <li><time>08:30</time> <strong>Nộp bài tập 3</strong><p>Trễ 10 phút.</p></li>
  <li class="th-timeline--success">…</li>
</ol>
```
