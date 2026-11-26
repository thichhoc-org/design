# Utilities (web)

Small building blocks for an app's own components. React only
(`packages/ui/src/utilities.tsx`); Flutter has these in the framework
(`Semantics`, `Overlay`, `FocusScope`/`FocusTrap` in routes, no SSR).

## VisuallyHidden

Text for screen readers only (Tailwind `sr-only`, `@thichhoc-org/css`
`th-sr-only`). `focusable` shows it again while it or a child has focus —
a "Bỏ qua, tới nội dung chính" link.

## Portal

Renders `children` at the end of `<body>` (or `container`), outside any
`overflow: hidden` or stacking context. Renders nothing on the server.
Dialog, Sheet, Toast and Select already portal through Base UI; this is
for an app's own floating UI.

## FocusTrap

Keeps Tab / Shift+Tab inside while `active` (default true): focus moves to
`initialFocus` or the first tabbable element, focus that escapes is pulled
back, and on release focus returns to where it was (`returnFocus`). Dialog
and Sheet already trap focus; use this for a custom modal surface (a
full-screen exam).

## ClientOnly

Renders `children` only in the browser, `fallback` on the server and during
hydration (no mismatch). For code that reads `window`, the clipboard or the
user's time zone. `useIsClient()` is the same as a hook.
