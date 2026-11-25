# DescriptionList

Read-only label/value pairs in a grid: a student's profile, an order's
details. React `DescriptionList` ↔ Flutter `ThDescriptionList`. Ant's
"Descriptions".

## Anatomy

```
Thông tin học sinh                      title (title type), optional
Họ tên            Lớp           Ngày sinh       label: small ink-faint
Nguyễn Lan Anh    6A            12/03/2014      value: body ink
Địa chỉ
12 Lê Lợi, Huế                                  span 2 or more
```

Columns from the grid breakpoints (window width, as Grid): default 1 on
phones, 2 from `sm`, 3 from `lg`. Items flow in order; an item `span`s up
to the current column count. Gaps: 6 units across, 4 down; label 1 unit
above its value.

- `layout: horizontal`: label and value on one line, label in the first
  2⁄5 of the item.
- `bordered`: a box with radius `lg` and `rule` lines between every cell,
  each cell padded 3 × 4 units; labels on `paper-shade` in horizontal
  layout. A short last row leaves a blank cell (lines still close it).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ label, value, span? }[]` (Flutter `ThDescriptionItem(label:, value: / child:, span:)`) | — | Values are text or any node. |
| `columns` | `GridSpan` (number or per breakpoint) / `ThGridSpan` | `{ base: 1, sm: 2, lg: 3 }` | |
| `layout` | `vertical` · `horizontal` | `vertical` | |
| `bordered` | boolean | `false` | |
| `title` | node / String | — | Heading above (web `headingLevel`, default 3). |

## Accessibility

Web: a `<dl>`; each pair is a `<div>` holding `<dt>` and `<dd>`. Flutter:
each pair is one semantics node, "label: value".

## Tokens used

`ink`, `ink-faint`, `rule`, `paper-shade`, `paper-card`; `text-title`,
`text-small`, `text-body`; `radius-lg`; `space-unit`; `breakpoint-*`.

## Static pages

```html
<dl class="th-dl">
  <div><dt>Họ tên</dt><dd>Nguyễn Lan Anh</dd></div>
  <div><dt>Lớp</dt><dd>6A</dd></div>
</dl>
```

Columns fill the width at 56 units minimum each; `th-dl--bordered` draws
the cell lines.
