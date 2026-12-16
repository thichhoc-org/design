#!/usr/bin/env node
/* ============================================================
   build.mjs — generate @thichhoc-org/antd-theme from the tokens.

     node scripts/build.mjs          write dist/
     node scripts/build.mjs --check  fail if dist/ differs from what would be written

   Ant Design 6 themes through <ConfigProvider theme={…}>: seed and map
   tokens (colours, radii, control heights, type, motion) plus per-component
   tokens, all at run time, no build plugin. antd derives hover, active and
   tint shades with colour maths, so it needs literal colours, not var():
   the values are written out per scheme from tokens.json, as tokens.g.dart
   is. Nothing here is a new design value.

   Outputs: dist/index.js     antdTheme({ scheme, density }) → ThemeConfig
            dist/index.d.ts   its types
   ============================================================ */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PKG = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const tokens = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("@thichhoc-org/tokens/tokens.json")), "utf8"));

const { size, radius, text, motion, font, elevation, density } = tokens;
const compact = density.compact.size;
const stack = (role) => `var(--font-${role}-face, "${font[role].family}"), ${font[role].fallback}`; // same hook as tokens.css
const bezier = (b) => `cubic-bezier(${b.join(", ")})`;
const ms = (n) => `${n / 1000}s`;
const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

/** Global tokens for one scheme (colours only; the rest is shared). */
function colours(c, scheme) {
  return {
    colorPrimary: c.accent,
    colorInfo: c.accent,
    colorLink: c.accent,
    colorSuccess: c.success,
    colorWarning: c.warning,
    colorError: c.danger,
    colorTextBase: c.ink,
    colorBgBase: c["paper-card"],
    colorText: c.ink,
    colorTextSecondary: c["ink-soft"],
    colorTextTertiary: c["ink-faint"],
    // antd fades placeholders to 25% ink; thichhoc keeps them AA (ink-faint).
    colorTextPlaceholder: c["ink-faint"],
    colorTextLightSolid: c["on-accent"],
    colorBgLayout: c.paper,
    colorBgContainer: c["paper-card"],
    colorBgElevated: c["paper-card"],
    colorBgMask: alpha(c.scrim, 0.45), // tokens.json color.scrim: "about 45%"
    // Field and button outlines must reach 3:1 (rule-strong); hairlines are rule.
    colorBorder: c["rule-strong"],
    colorBorderSecondary: c.rule,
    colorSplit: c.rule,
    colorFillAlter: c["paper-shade"],
    colorPrimaryHover: c["accent-strong"],
    colorPrimaryActive: c["accent-strong"],
    colorPrimaryBg: c["accent-soft"],
    // Text on the soft fills: antd's dark palette lands below AA, the tokens do not.
    colorPrimaryText: c.accent,
    colorPrimaryTextHover: c["accent-strong"],
    colorPrimaryTextActive: c["accent-strong"],
    colorSuccessText: c.success,
    colorWarningText: c.warning,
    colorErrorText: c.danger,
    colorSuccessBg: c["success-soft"],
    colorWarningBg: c["warning-soft"],
    colorErrorBg: c["danger-soft"],
    colorInfoBg: c["accent-soft"],
    controlItemBgActive: c["accent-soft"],
    boxShadow: scheme === "dark" ? `0 0 0 1px ${c.rule}` : elevation["3"].css,
    boxShadowSecondary: scheme === "dark" ? `0 0 0 1px ${c.rule}` : elevation["2"].css,
    boxShadowTertiary: scheme === "dark" ? "none" : elevation["1"].css,
  };
}

const SHARED = {
  fontFamily: stack("body"),
  fontFamilyCode: stack("mono"),
  fontSize: text.body.size, // 16: also keeps iOS from zooming into fields
  fontSizeSM: text.small.size,
  fontSizeLG: text.title.size,
  fontSizeHeading1: text.h1.size,
  fontSizeHeading2: text.h2.size,
  fontSizeHeading3: text.h3.size,
  fontSizeHeading4: text.title.size,
  fontSizeHeading5: text.body.size,
  fontWeightStrong: text.label.weight,
  borderRadius: radius.md,
  borderRadiusSM: radius.sm,
  borderRadiusLG: radius.lg,
  motionDurationFast: ms(motion["duration-fast"]),
  motionDurationMid: ms(motion["duration-base"]),
  motionDurationSlow: ms(motion["duration-slow"]),
  motionEaseInOut: bezier(motion["ease-standard"]),
  motionEaseOut: bezier(motion["ease-enter"]),
  lineWidthFocus: tokens.focus.inner.width,
};

const heights = (d) => ({
  controlHeight: d === "compact" ? compact["control-md"] : size["control-md"],
  controlHeightSM: d === "compact" ? compact["control-sm"] : size["control-sm"],
  controlHeightLG: d === "compact" ? compact["control-lg"] : size["control-lg"],
});

function components(c) {
  return {
    Button: { fontWeight: text.label.weight, primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", contentFontSize: text.label.size },
    Tag: { borderRadiusSM: radius.sm },
    Card: { borderRadiusLG: radius.lg },
    Modal: { borderRadiusLG: radius.sheet },
    Drawer: { borderRadiusLG: radius.sheet },
    Table: { headerBg: c["paper-shade"], headerColor: c["ink-soft"], rowHoverBg: c["paper-shade"], borderColor: c.rule },
    Tabs: { inkBarColor: c.accent, itemSelectedColor: c.ink, itemColor: c["ink-soft"], itemHoverColor: c.ink, titleFontSize: text.label.size },
    Layout: { bodyBg: c.paper, headerBg: c["paper-card"], siderBg: c["paper-card"] },
    Menu: { itemSelectedBg: c["accent-soft"], itemSelectedColor: c.accent, itemBg: "transparent" },
  };
}

const THEMES = {};
for (const scheme of ["light", "dark"]) {
  for (const d of ["comfortable", "compact"]) {
    const c = tokens.color[scheme];
    THEMES[`${scheme}-${d}`] = { token: { ...colours(c, scheme), ...SHARED, ...heights(d) }, components: components(c) };
  }
}

const js = `/* AUTO-GENERATED from @thichhoc-org/tokens by packages/antd-theme/scripts/build.mjs.
   Do not edit by hand. Token set ${tokens.version}. */
import { theme } from "antd";

const THEMES = ${JSON.stringify(THEMES, null, 2)};

// darkAlgorithm re-derives seed colours (colorPrimary…) for a dark page; the
// thichhoc dark colours are already dark-tuned, so a last step pins every
// literal back after antd has derived the shades it still owns. The algorithm
// array is built once per theme: antd caches a theme by its functions, and a
// new function on every render would rebuild that cache each time.
const ALGORITHMS = Object.fromEntries(
  Object.entries(THEMES).map(([key, t]) => {
    const pinned = Object.freeze({ ...t.token });
    const pin = (_seed, map) => ({ ...map, ...pinned });
    return [key, [key.startsWith("dark") ? theme.darkAlgorithm : theme.defaultAlgorithm, pin]];
  }),
);

/**
 * The thichhoc theme for <ConfigProvider theme={…}>.
 * scheme: "light" | "dark"; density: "comfortable" | "compact".
 */
export function antdTheme({ scheme = "light", density = "comfortable" } = {}) {
  const key = \`\${scheme}-\${density}\`;
  const t = THEMES[key];
  if (!t) throw new Error(\`antdTheme: unknown scheme/density \${scheme}/\${density}\`);
  return {
    algorithm: ALGORITHMS[key],
    token: { ...t.token },
    components: Object.fromEntries(Object.entries(t.components).map(([k, v]) => [k, { ...v }])),
  };
}

export { THEMES };
`;

const dts = `/* AUTO-GENERATED by packages/antd-theme/scripts/build.mjs. */
import type { ThemeConfig } from "antd";

export type Scheme = "light" | "dark";
export type Density = "comfortable" | "compact";

/** The thichhoc theme for <ConfigProvider theme={…}>. */
export function antdTheme(options?: { scheme?: Scheme; density?: Density }): ThemeConfig;

export const THEMES: Record<\`\${Scheme}-\${Density}\`, Required<Pick<ThemeConfig, "token" | "components">>>;
`;

const OUTPUTS = { "dist/index.js": js, "dist/index.d.ts": dts };
const stale = [];
for (const [rel, content] of Object.entries(OUTPUTS)) {
  const file = join(PKG, rel);
  if (CHECK) {
    if (!existsSync(file) || readFileSync(file, "utf8") !== content) stale.push(rel);
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
}
if (stale.length) {
  console.error(`antd-theme: out of date, run \`pnpm --filter @thichhoc-org/antd-theme build\`:\n  ${stale.join("\n  ")}`);
  process.exit(1);
}
console.log(`antd-theme: ${CHECK ? "up to date" : "wrote"} ${Object.keys(OUTPUTS).join(", ")} (${Object.keys(THEMES).length} themes)`);
