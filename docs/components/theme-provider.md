# ThemeProvider

App-wide settings: colour scheme, density, locale and reduced motion. React
`ThemeProvider` (`packages/ui/src/theme-provider.tsx`) ↔ Flutter `ThTheme`
(`ThTheme.light/dark(...)`) plus `ThThemeScope` for a subtree.
Contract row: [README](README.md#foundations-28).

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| `scheme` | `light` · `dark` · `auto` | `light` | Web: `data-theme` on `<html>`. Flutter: `ThScheme.themeMode` for `MaterialApp.themeMode`, or `ThThemeScope(scheme:)` for a subtree. Dark is opt-in (docs/architecture.md). |
| `density` | `comfortable` · `compact` | `comfortable` | Switches the tokens under `density` in tokens.json: `control-sm/md/lg` 36/44/52 → 32/36/44, `row` 56 → 44, `inset` 16 → 12. Web: `data-density` (any element); Flutter: `context.th.sizes`. |
| `locale` | `vi` · `en` | `vi` | Picks the built-in strings table (below). Web also sets `lang`. |
| `reducedMotion` | `system` · `reduce` | `system` | `reduce` forces every duration token to 0 (an in-app setting), as the OS preference does. It can only add reduction, never remove the OS's. Flutter: `reduceMotion: true`. |
| `strings` | partial table | — | Replace single strings, merged over the locale's table. |

Compact is for dense, pointer-first views (admin tables, toolbars, desktop
settings). It never changes `hit`: a control drawn under 44 pads its target
invisibly (web: a `::before` computed from `--hit`; Flutter: `HitPad`).
Single-line fields are drawn 36 tall and are full-width targets.

## Built-in strings

One table per platform with the same keys — `packages/ui/src/strings.ts`,
`flutter/thichhoc_ui/lib/src/strings.dart`. Each string is still an
overridable prop/parameter on its component; the table only supplies the
default.

| Key | vi | en | Used by |
|---|---|---|---|
| `close` | Đóng | Close | Dialog, Sheet, Banner, Toast × (Flutter: also the barrier) |
| `loading` | Đang tải | Loading | Spinner |
| `busy` (Flutter) | Đang xử lý | Working | loading Button / IconButton |
| `notifications` | Thông báo | Notifications | toast region |
| `externalLink` | (mở trong tab mới) / Mở ngoài ứng dụng | (opens in a new tab) / Opens outside the app | TextLink `external` |
| `copy`, `copied` | Sao chép, Đã sao chép | Copy, Copied | copyable Text / Paragraph |
| `expand`, `collapse` | Xem thêm, Thu gọn | Show more, Show less | expandable Paragraph |
| `confirm`, `cancel` | Đồng ý, Huỷ | OK, Cancel | `useDialog()` / `ThDialog.confirm` |
| `preview` | Bản xem thử | Preview | Watermark |

## Web

```tsx
// app/layout.tsx — the attributes on the server render, so the first paint is right.
<html {...themeAttributes({ scheme: "auto", density: "compact" })} className={…}>
  <body><AppProvider scheme="auto" density="compact">{children}</AppProvider></body>
</html>
```

- The **root** provider (no provider above it) writes `data-theme`,
  `data-density`, `data-motion` and `lang` on `<html>`, and restores them on
  unmount. `scoped` keeps it on a wrapper instead.
- A **nested** provider renders a `display: contents` wrapper carrying
  `data-density`, `data-motion` and `lang`, and inherits everything it does
  not set. `scheme` only applies at the document level: dialogs and toasts
  portal to `<body>`, outside any wrapper.
- `useTheme()` returns the settings and `strings`; `useStrings()` the strings.
- Without a provider, components use the defaults.

## Flutter

```dart
MaterialApp(
  theme: ThTheme.light(density: ThDensity.compact, locale: ThLocale.en),
  darkTheme: ThTheme.dark(density: ThDensity.compact, locale: ThLocale.en),
  themeMode: ThScheme.auto.themeMode,
);

ThThemeScope(density: ThDensity.compact, child: table) // one subtree
```

The settings ride on `ThThemeExtension`; `context.th` exposes `density`,
`sizes` (`ThDensityValues`), `locale`, `strings` and `reduceMotion`.
`ThThemeScope` can also switch the scheme of a subtree (it rebuilds the
theme), which the web cannot.

## Tokens used

`density.compact.*`, `size.control-*`, `size.row`, `size.hit`, `space.inset`,
`motion.duration-*`.
