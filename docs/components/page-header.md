# PageHeader

The top of every page: back link or breadcrumb, title, description, actions.
React `PageHeader` (`packages/ui/src/page-header.tsx`) ↔ Flutter
`ThPageHeader`. Contract row: [README](README.md#layout-25). Static pages:
`.th-page-header`, `__row`, `__actions`.

## Anatomy

```
‹ Quay lại     (or the breadcrumb slot)
Lớp 9A · Toán                         [Xuất bảng điểm] [Thêm học sinh]
32 học sinh · năm học 2026–2027
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | node / String | — | The page's `<h1>` (Flutter: a header node), `h1` type. Long words break rather than overflow. |
| `description` | node / String | — | `lead` type, `ink-soft`. |
| `breadcrumb` | node / Widget | — | Slot above the title. The Breadcrumb component comes with Navigation (#30); any trail works. |
| `back` | `{ href, render, onClick, label }` / `onBack` + `backLabel` | — | A ghost `sm` Button with a chevron, label "Quay lại". |
| `actions` | node / `List<Widget>` | — | Beside the title when there is room, under it on a phone (web: flex-wrap with a 320 basis for the title; Flutter: below `sm` of the header's own width). |

## The edge rule

PageHeader adds **no side padding**. Inside the page frame (AppShell content,
`frameClass()` / `ThFrame`, `.th-page`) its edge is the content edge, which is
the header logo's edge. The back button is pulled out by its own padding so
the chevron, not the button's box, sits on that edge.

## Accessibility

One `h1` per page — PageHeader's. The back link is a link when it has `href`,
otherwise a button.

## Tokens used

`text-h1`, `text-lead`, `ink`, `ink-soft`; Button tokens; `space.unit`;
`breakpoint.sm` (Flutter).
