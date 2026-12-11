# @thichhoc-org/antd-theme

The thichhoc look for apps built on **Ant Design 6**: `<ConfigProvider>`
themes (light, dark, compact) generated from `@thichhoc-org/tokens`.

```tsx
import { ConfigProvider } from "antd";
import { antdTheme } from "@thichhoc-org/antd-theme";

<ConfigProvider theme={antdTheme({ scheme: "light" })}>{children}</ConfigProvider>;
```

Setup for Next.js, fonts, dark mode and the token mapping:
[docs/antd.md](../../docs/antd.md).

`dist/` is generated (`pnpm --filter @thichhoc-org/antd-theme build`); never
edit it by hand. `antd` is a peer dependency (≥ 6); the tokens are written into
`dist/` at build time, so the app does not need `@thichhoc-org/tokens` for the
theme itself.
