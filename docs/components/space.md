# Space

Inline spacing of controls, and the compact mode that joins them into one
group. React `Space` (`packages/ui/src/space.tsx`) ↔ Flutter `ThSpaceGroup`
(`ThSpace` is taken by the spacing tokens). Contract row:
[README](README.md#layout-25). Static pages: `.th-space`, `.th-space--compact`.

## Anatomy

```
gap:      [ Huỷ ]  [ Lưu ]
compact:  ( Ngày | Tuần | Tháng )        ( Tìm bài học…        | Tìm )
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `children` | controls | — | Buttons, icon buttons, fields. |
| `direction` | `horizontal` · `vertical` | `horizontal` | Vertical: every control as wide as the widest. |
| `gap` | Gap | `sm` (12) | Ignored when `compact`. |
| `align` | `start` · `center` · `end` · `baseline` | `center`; `end` when compact | `end` lines a labelled field up with its button. |
| `wrap` | boolean | `true` | Horizontal, not compact. |
| `compact` | boolean | `false` | Join the controls. |
| `label` | string | — | Accessible name of a compact group. |

## Compact

No gap; neighbours overlap by the 1 px border so two borders never sit side by
side; only the outer corners stay round; the hovered or focused control rises
above its neighbours so its border and focus ring are whole. The group is
`role="group"` (web) / a semantics container (Flutter) named by `label`.

Which controls join:

- **Web**: any direct child that draws its own border (Button, IconButton, a
  native input), and an element marked `data-th-join` inside a child —
  TextField marks its frame, so a labelled field + button group works.
- **Flutter**: `ThButton` and `ThTextField` read the group (`ThJoin`) and square
  their inner corners. Wrap a field in `Expanded` to let it take the row:
  `ThSpaceGroup(compact: true, children: [Expanded(child: ThTextField(…)), ThButton(…)])`.

A field in a compact group should not show a hint: the hint would push its
frame off the button's line.

## Accessibility

Controls keep their own semantics and tab order. Name a compact group with
`label` when its purpose is not obvious from the controls ("Chế độ xem").

## Tokens used

`space.unit` (gap scale); the controls' own tokens; 1 px border (`Th.border`).
