# Breadcrumb

Where this page sits: the trail of pages above it, each one a link, ending at
the current page. React `Breadcrumb` (`packages/ui/src/breadcrumb.tsx`) ↔
Flutter `ThBreadcrumb`. Contract row: [README](README.md#navigation-30).
Static pages: `.th-breadcrumb`. Goes in PageHeader's `breadcrumb` slot.

## Anatomy

```
wide     Trang chủ › Lớp học › Lớp 9A › Toán
phone    [⋯] › Lớp 9A › Toán          ⋯ opens: Trang chủ, Lớp học
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ label, href?, render?, onClick? }[]` (Flutter `ThBreadcrumbItem(label, onPressed)`) | — | Top first. The last item is the current page: plain text, `aria-current="page"`. |
| `collapse` | `auto` · `always` · `never` | `auto` | Collapsed: a "⋯" button holding every page but the last two, which stay visible. `auto` collapses below `sm` (web: the viewport; Flutter: the trail's own width) when there are more than two items. |
| `separator` | node / Widget | chevron-right | `icon-sm`, `ink-faint`, hidden from screen readers. |
| `label` | string | strings `breadcrumb` ("Đường dẫn") | Name of the `<nav>`. |
| `moreLabel` | string | strings `showPath` ("Hiện các trang trước") | Name of the "⋯" button. |

## Look

`text-small`. Links `ink-soft`, underline on hover, `ink` on hover; the
current page `ink`. A label longer than the room truncates with an ellipsis
(each item at most 16 rem wide on the web, a third of the trail in Flutter).
The "⋯" button is a ghost `sm` IconButton (44 hit) that opens a
[DropdownMenu](dropdown-menu.md) of the hidden pages, in order.

## Accessibility

`<nav aria-label="Đường dẫn"><ol>…</ol></nav>`; separators are
`aria-hidden`; the current page has `aria-current="page"`. Links get a 44-tall
hit area. Flutter: a labelled semantics container; links are `link` nodes,
the current page is plain text marked selected.

## `@thichhoc-org/css`

`<nav aria-label="Đường dẫn"><ol class="th-breadcrumb">` with `<li><a>` items
and the current page as `<li aria-current="page">`; the chevrons are drawn by
the stylesheet. No collapsing on static pages.

## Tokens used

`ink`, `ink-soft`, `ink-faint`; `text-small`; `icon-sm`, `hit`;
`breakpoint.sm`; IconButton and DropdownMenu tokens.
