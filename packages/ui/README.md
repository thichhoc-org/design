# @thichhoc-org/ui

React 19 components of the thichhoc design system, on Tailwind 4 and
[Base UI](https://base-ui.com), styled only from `@thichhoc-org/tokens`.
The contract shared with Flutter is [`docs/components/README.md`](../../docs/components/README.md);
each component has its own spec beside it.

## Use it in a Next.js app

Install `@thichhoc-org/ui` and `@thichhoc-org/tokens` (see the Distribution issue for
the source), then:

```css
/* app/globals.css */
@import "tailwindcss";
@import "@thichhoc-org/tokens/tokens.css";
@import "@thichhoc-org/tokens/theme.css";
@import "@thichhoc-org/ui/styles.css";
```

`@thichhoc-org/ui/styles.css` carries `@source "./"`, which points Tailwind at the
compiled components in `node_modules/@thichhoc-org/ui/dist`, so their classes are
generated without any extra line. If your setup drops that (an older Tailwind,
a CSS pipeline that inlines imports before Tailwind sees them), add it
yourself, relative to the CSS file:

```css
@source "../node_modules/@thichhoc-org/ui/dist";
```

```tsx
// app/layout.tsx
import { ToastProvider } from "@thichhoc-org/ui";

<html lang="vi" className={`${display.variable} ${body.variable}`}>
  <body className="bg-paper text-ink font-body">
    <ToastProvider>{children}</ToastProvider>
  </body>
</html>
```

```tsx
import { Button, Card, TextField, toast } from "@thichhoc-org/ui";
import Link from "next/link";

<Button render={<Link href="/khoa-hoc" />}>Xem khoá học</Button>
```

- No `transpilePackages`: `dist/` is plain ES modules with `.d.ts`, and every
  component that needs the client carries `"use client"`. Badge, Spinner,
  Skeleton and EmptyState are server-safe.
- Dark mode is opt-in: `data-theme="dark"` (or `"auto"`) on `<html>`.
- `className` on a component is for layout (margin, width, grid placement).
  Classes are appended, not merged, so do not restyle through it.
- Built-in strings ("Đóng", "Đang tải", "Thông báo", "mở trong tab mới") are
  Vietnamese; each has a prop to override it where it appears.

## Develop

```bash
pnpm --filter @thichhoc-org/ui storybook        # http://localhost:6106, light/dark in the toolbar
pnpm --filter @thichhoc-org/ui test             # typecheck + vitest
pnpm --filter @thichhoc-org/ui build            # tsc → dist/, copies styles.css
pnpm --filter @thichhoc-org/ui build-storybook  # static Storybook in storybook-static/
```

Rules: no raw hex, px or durations in a component — Tailwind utilities from
the token bridge (`bg-paper-card`, `h-control-md`, `rounded-md`, `shadow-1`,
`duration-(--duration-fast)`) or CSS variables. Comments and identifiers in
English; user-facing copy and stories in Vietnamese. A change to a component
updates its `docs/components/<name>.md` and the Flutter widget in the same PR.
