# Pagination

Moves through a long list one page at a time, or loads more of it. React
`Pagination` (`packages/ui/src/pagination.tsx`) ↔ Flutter `ThPagination`.
Contract row: [README](README.md#navigation-30). Static pages:
`.th-pagination`. Fully controlled, so a Table or a list owns the state and
plugs it in.

## Anatomy

```
pages    ‹  1  …  4 [5] 6  …  12  ›     21–40 trên 230   [20 / trang ▾]   Đến trang [  ]
simple   ‹  5 / 12  ›
loadMore              Đã hiện 40 / 230
                        [ Tải thêm ]
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `page` | number | — | 1-based, controlled. |
| `pageSize` | number | — | Controlled. |
| `total` | number | — | Number of rows. Page count = ⌈total / pageSize⌉, at least 1. |
| `onPageChange(page)` | callback | — | Flutter `onPageChanged`. `null` (Flutter) / absent: disabled. |
| `onPageSizeChange(size)` | callback | — | Flutter `onPageSizeChanged`. Given → the page-size menu shows. The caller usually resets `page` to 1. |
| `pageSizeOptions` | number[] | `[10, 20, 50, 100]` | |
| `variant` | `pages` · `simple` · `loadMore` | `pages` | `pages` becomes `simple` below `sm` (web: viewport; Flutter: own width). |
| `size` | `md` · `sm` | `md` | `sm`: `control-sm` buttons, still 44 hit. |
| `siblings` | number | 1 | Page buttons each side of the current one. First and last always show; gaps become "…". Near either end the window widens instead, so the row keeps 2 × siblings + 5 slots and buttons do not jump while paging (`pageItems` / `ThPagination.pageItems`). |
| `showTotal` | boolean | `false` | "21–40 trên 230" (strings `range`). |
| `showJumper` | boolean | `false` | "Đến trang" number field; Enter goes (clamped to 1…count). |
| `loading` | boolean | `false` | `loadMore`: the button shows a spinner and ignores presses. |
| `disabled` | boolean | `false` | Web; Flutter: `onPageChanged: null`. |
| `label` | string | strings `pagination` ("Phân trang") | |

`loadMore`: a secondary Button "Tải thêm" (strings `loadMore`) under
"Đã hiện 40 / 230" (strings `shown`); pressing it calls `onPageChange(page + 1)`.
The button disappears once every row is shown.

## Look

Page buttons are `control-md` squares (min width; three digits widen them),
`radius-md`, `text-label` `ink-soft`, hover `paper-shade`; the current page
`accent-soft` + `accent`. Prev / next are ghost icon buttons with chevrons.
"…" is `ink-faint` text. Total and "x / y" are `text-small` `ink-soft`. The
row wraps: total, page size and jumper drop under the buttons on a narrow
screen. Disabled 45 %.

## Accessibility

`<nav aria-label="Phân trang">`. Page buttons are named "Trang 5" (strings
`page`); the current one has `aria-current="page"`. Prev / next are named
(strings `previousPage`, `nextPage`) and disabled at the ends. The page-size
menu is a DropdownMenu with checked items (strings `pageSize`, named by
`pageSizeLabel`). `simple` reads "Trang 5 / 12" (strings `pageOf`). Flutter:
buttons with the same names; the current one `selected`.

## Tokens used

`accent`, `accent-soft`, `ink-soft`, `ink-faint`, `paper-shade`; `control-md`,
`control-sm`, `hit`, `icon`; `text-label`, `text-small`; `radius-md`;
`breakpoint.sm`; Button, IconButton, DropdownMenu tokens.
