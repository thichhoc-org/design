import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { antdTheme, THEMES } from "../dist/index.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(join(PKG, "package.json"));
const { theme } = require("antd");
const tokens = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve("@thichhoc-org/tokens/tokens.json")), "utf8"));
const ANTD = realpathSync(join(PKG, "node_modules/antd"));

test("dist/ is what the tokens generate", () => {
  execFileSync(process.execPath, [join(PKG, "scripts/build.mjs"), "--check"], { stdio: "pipe" });
});

test("every global token the theme sets is an antd 6 token", () => {
  const known = theme.getDesignToken();
  for (const [name, t] of Object.entries(THEMES)) {
    for (const key of Object.keys(t.token)) assert.ok(key in known, `${name}: ${key} is not an antd token`);
  }
});

test("every component token the theme sets exists in antd 6", () => {
  for (const [component, values] of Object.entries(THEMES["light-comfortable"].components)) {
    const dir = join(ANTD, "es", component.replace(/^./, (c) => c.toLowerCase()), "style");
    const types = readdirSync(dir).filter((f) => f.endsWith(".d.ts")).map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
    const global = theme.getDesignToken();
    for (const key of Object.keys(values)) {
      assert.ok(new RegExp(`\\b${key}\\??:`).test(types) || key in global, `${component}.${key} is not an antd token`);
    }
  }
});

test("antd accepts the themes and keeps the thichhoc values", () => {
  for (const scheme of ["light", "dark"]) {
    const t = theme.getDesignToken(antdTheme({ scheme }));
    assert.equal(t.colorPrimary.toLowerCase(), tokens.color[scheme].accent);
    assert.equal(t.colorBgLayout.toLowerCase(), tokens.color[scheme].paper);
    assert.equal(t.colorText.toLowerCase(), tokens.color[scheme].ink);
    assert.equal(t.controlHeight, tokens.size["control-md"]);
    assert.equal(t.borderRadius, tokens.radius.md);
  }
  assert.equal(theme.getDesignToken(antdTheme({ density: "compact" })).controlHeight, tokens.density.compact.size["control-md"]);
  assert.throws(() => antdTheme({ scheme: "sepia" }));
});

test("antdTheme returns the same algorithm functions on every call", () => {
  const a = antdTheme({ scheme: "dark" });
  const b = antdTheme({ scheme: "dark" });
  assert.equal(a.algorithm, b.algorithm);
  assert.notEqual(a.token, b.token, "callers get their own token object to change");
});

/* WCAG 2 contrast of antd's final tokens, translucent colours laid over the background. */
function rgb(c, under = [255, 255, 255]) {
  const m = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  let r, g, b, a;
  if (m) [r, g, b, a] = [...[0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)), m[2] ? parseInt(m[2], 16) / 255 : 1];
  else [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number);
  return [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
}
function ratio(fg, bg) {
  const lum = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = rgb(bg);
  const [l1, l2] = [lum(rgb(fg, back)), lum(back)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test("text antd draws from the theme meets AA in light and dark", () => {
  const pairs = [
    ["colorText", "colorBgContainer"],
    ["colorText", "colorBgLayout"],
    ["colorTextSecondary", "colorBgContainer"],
    ["colorTextTertiary", "colorBgContainer"],
    ["colorTextPlaceholder", "colorBgContainer"],
    ["colorTextLightSolid", "colorPrimary"],
    ["colorTextLightSolid", "colorPrimaryHover"],
    ["colorTextLightSolid", "colorError"],
    ["colorLink", "colorBgContainer"],
    ["colorSuccessText", "colorSuccessBg"],
    ["colorWarningText", "colorWarningBg"],
    ["colorErrorText", "colorErrorBg"],
    ["colorPrimaryText", "colorPrimaryBg"],
  ];
  const failures = [];
  for (const scheme of ["light", "dark"]) {
    const t = theme.getDesignToken(antdTheme({ scheme }));
    for (const [fg, bg] of pairs) {
      const r = ratio(t[fg], t[bg]);
      if (r < 4.5) failures.push(`${scheme}: ${fg} ${t[fg]} on ${bg} ${t[bg]} = ${r.toFixed(2)}`);
    }
  }
  assert.deepEqual(failures, []);
});
