# Tour

A guided walk through a screen for first-time users: a spotlight on one control
at a time, with a card that explains it. React `Tour` ↔ Flutter `ThTour.show`.
Always skippable; never the only place a feature is explained.

## Anatomy

```
 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   scrim (45 %) over the page
 ░░░░░░┌───────────────┐░░░░░░░░░░░   a hole around the target, 2 units (8) of padding,
 ░░░░░░│  [ target ]   │░░░░░░░░░░░   radius md
 ░░░░░░└───────────────┘░░░░░░░░░░░
 ░░░░┌──────────────────────────┐░░
 ░░░░│ Tạo lớp đầu tiên          │░░   the Popover surface: title `label`, body `small`
 ░░░░│ Bấm đây để mời học sinh…  │░░
 ░░░░│ Bước 1/3  [Bỏ qua] [Tiếp] │░░   counter `caption` in ink-soft; Button sm ghost / primary
 ░░░░└──────────────────────────┘░░
```

A step without a target is a centred card (a welcome or a last word). The last
step's primary button reads "Xong"; from the second step a "Quay lại" button
sits before it.

## API

```tsx
<Tour
  open={open}
  onOpenChange={setOpen}
  steps={[
    { target: createRef, title: "Tạo lớp đầu tiên", body: "Bấm đây để mời học sinh vào lớp." },
    { target: () => document.getElementById("gradebook"), title: "Sổ điểm", side: "top" },
    { title: "Xong rồi!", body: "Bạn có thể xem lại hướng dẫn trong phần Trợ giúp." },
  ]}
  onFinish={markSeen}
/>
```

```dart
final finished = await ThTour.show(context, steps: [
  ThTourStep(target: createKey, title: 'Tạo lớp đầu tiên', body: 'Bấm đây để mời học sinh vào lớp.'),
  ThTourStep(title: 'Xong rồi!', body: '…'),
]);
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `steps` | `{ target?, title, body?, side? }[]` | — | React `target`: a ref, a function returning an element, or a CSS selector. Flutter: a `GlobalKey`. `side` as Popover (`bottom`). |
| `open` / `onOpenChange` | | — | React. Esc, "Bỏ qua" and "Xong" close it. Flutter: `show` returns `true` when finished, `false` when skipped. |
| `current` / `defaultCurrent` / `onCurrentChange` | number | 0 | Flutter: `initial`, `onCurrentChanged`. |
| `onFinish` / `onSkip` | () => void | — | React. |
| `spotlight` | boolean | `true` | `false`: no scrim, the card alone points at the target. |
| labels | `skipLabel`, `previousLabel`, `nextLabel`, `finishLabel` | locale "Bỏ qua", "Quay lại", "Tiếp", "Xong" | Counter "Bước {current}/{total}". |

## Behaviour

- The target is scrolled into view (smooth, instant under reduced motion) and
  the spotlight follows it on scroll and resize.
- Keyboard: → / ← next and back, Esc skips, Tab stays inside the card (modal).
- Reduced motion: the spotlight and the card jump to the next target instead of
  sliding; nothing fades.

## Accessibility

- A modal dialog named by the step title and described by the body; focus
  starts on the primary button and returns to where it was when the tour ends.
- The counter is part of the description ("Bước 2/3").
- The scrim is not a dismiss target (a stray tap must not end the tour); Esc
  and "Bỏ qua" are.

## Tokens used

`scrim`, `paper-card`, `rule`, `ink`, `ink-soft`; `space-unit`,
`space-gutter`; `text-label`, `text-small`, `text-caption`; `radius-lg`,
`radius-md`; `elev-2`; `duration-base`, `ease-standard`.
