# List

A list of records with a header, a footer, a loading and an empty state, a
"load more" button and a pagination slot; rows by default, a card grid in
grid mode. React `List` ↔ Flutter `ThList`. Rows are usually
[ListRow](list-row.md)s; paging is [Pagination](pagination.md)'s job.

## Anatomy

```
┌─────────────────────────────────┐
│ header                          │   inset padding, rule below
├─────────────────────────────────┤
│ row                             │   items, rule between them
│ row                             │
├─────────────────────────────────┤
│ footer                          │   small ink-soft, rule above
└─────────────────────────────────┘
          [ Tải thêm ]                load more: secondary sm Button, centred, 3 units below
                       ‹ 1 2 3 ›      pagination slot: end-aligned, 3 units below
```

- `bordered` (default): a `paper-card` box, radius `lg`, `rule` border,
  clipping its rows. `bordered={false}`: no box, only the lines between rows.
- **Grid mode** (`grid`): items in a grid of `columns` (GridSpan, default
  `{ base: 1, sm: 2, lg: 3 }`) with a `gap` from the layout scale (default
  `md`); no box, no lines — each item is usually a Card. Header and footer
  sit above and below the grid.
- **Loading** (`loading`): three skeleton rows (grid: three skeleton cards)
  replace the items; the list is marked busy.
- **Empty**: when `items` is empty and not loading, `empty` shows instead —
  by default an EmptyState titled "Chưa có dữ liệu" (strings `noData`) with
  the `empty` illustration.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | T[] | — | |
| `renderItem` (Flutter `itemBuilder`) | (item, index) → node (Flutter `(context, item, index)`) | — | Usually a ListRow; in grid mode a Card. |
| `itemKey` | (item, index) → key | index | Web only. |
| `header` · `footer` | node / Widget | — | |
| `bordered` | boolean | `true` | Row mode only. |
| `grid` | `{ columns?, gap? }` (Flutter `ThListGrid(columns:, gap:)`) | — | Grid mode. |
| `loading` | boolean | `false` | |
| `empty` | node / Widget | EmptyState | |
| `onLoadMore` | () → void | — | Shows the load-more button ("Tải thêm", strings `loadMore`), hidden while `loading`. For cursor-based feeds with no known total; with a total use `Pagination variant="loadMore"` in `pagination`. |
| `loadingMore` | boolean | `false` | The button shows its spinner. |
| `hasMore` | boolean | `true` | False hides the button. |
| `loadMoreLabel` | string | strings `loadMore` | |
| `pagination` | node / Widget | — | A Pagination, under the list, end-aligned. |
| `label` | string | — | The list's accessible name. |

## Accessibility

Web: a `<ul role="list">` of `<li>`s (named by `label`), `aria-busy` while
loading. Flutter: a container named `label`. The load-more button keeps
focus while it loads; new items append after the ones already read.

## Tokens used

`paper-card`, `rule`, `ink-soft`; `inset`; `text-small`; `radius-lg`;
`space-unit`; the gap scale; `breakpoint-*`.
