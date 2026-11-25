# Result

The outcome of a whole flow or the reason a page cannot be shown: success,
info, warning, error, 403, 404, 500 — an illustration, a title, a sentence,
the way on. React `Result` ↔ Flutter `ThResult`. For an empty list use
[EmptyState](empty-state.md).

## Anatomy

```
          ┌──────────────┐
          │ illustration │     200 × 160, decorative
          └──────────────┘
        Đã nộp bài thành công   h3 type, ink, centred
     Thầy cô sẽ chấm trong 2 ngày.   body type, ink-soft, max app-width
       [Về trang chủ] [Xem bài]   Buttons, centred
         { children }            extra content (details card), 6 units below
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `status` | `success` · `info` · `warning` · `error` · `forbidden` (403) · `notFound` (404) · `serverError` (500) | `info` | Same values on both platforms (Flutter `ThResultStatus.notFound`). |
| `title` | node | locale default for 403/404/500 | Required for the other statuses. |
| `body` | node | locale default for 403/404/500 | One or two sentences. |
| `actions` | node (Flutter `List<Widget>`) | — | The way on: one primary, one secondary. |
| `children` | node (Flutter `child`) | — | Extra content under the actions. |
| `illustration` | node \| null (Flutter `Widget?`, `showIllustration`) | the status drawing | Replace it, or `null` / `showIllustration: false` to hide. |
| `headingLevel` | 1 · 2 · 3 | 1 | Web only: a result is usually the page's h1. |

Default copy (strings table): 403 "Bạn không có quyền xem trang này", 404
"Không tìm thấy trang", 500 "Đã có lỗi xảy ra", each with a body.

## Illustrations

Drawn once by `packages/ui/scripts/illustrations.mjs` (`pnpm --filter
@thichhoc-org/ui illustrations`; `pnpm check` fails on drift) into
`packages/ui/src/illustrations.g.ts` (colours as `var(--token)`) and
`flutter/thichhoc_ui/assets/illustrations/result_<status>.svg` (light
palette; `ThResult` maps every colour to the current scheme with a
flutter_svg `ColorMapper`). Palette tokens only, each status has its own
shape so it reads in greyscale, and the success drawing carries the daisy
from `@thichhoc-org/brand` unrecoloured. Never edit the outputs.

## Accessibility

The title is a heading; the illustration is hidden from assistive tech (the
title says it). `error` and `serverError` render `role="alert"` on the web
(Flutter: a live region).

## Tokens used

`paper-card`, `paper-shade`, `rule`, `rule-strong`, `ink`, `ink-soft`,
`accent`, `accent-soft`, `leaf`, `pollen`, `success(-soft)`,
`warning(-soft)`, `danger(-soft)`; `app-width`, `space-unit`; `text-h3`,
`text-body`.

## Static pages

`@thichhoc-org/css`: `.th-result` with `__art`, `__title`, `__body`,
`__actions`; inline the SVG from `illustrations.g.ts` (it reads the token
variables).
