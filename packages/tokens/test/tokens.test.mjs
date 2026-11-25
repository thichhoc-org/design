import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tokens } from "../dist/index.js";
import { contrast, grey, greyContrast } from "../scripts/contrast.mjs";

test("generated outputs match tokens.json", () => {
  execFileSync(process.execPath, ["scripts/build.mjs", "--check"], { stdio: "pipe" });
});

test("both schemes define the same colour keys", () => {
  assert.deepEqual(Object.keys(tokens.color.dark), Object.keys(tokens.color.light));
});

test("contrast checker matches known WCAG values", () => {
  assert.equal(contrast("#000000", "#ffffff").toFixed(1), "21.0");
  assert.equal(contrast("#777777", "#ffffff").toFixed(2), "4.48");
});

test("every CSS colour variable is bridged into the Tailwind theme", () => {
  const theme = readFileSync(new URL("../dist/theme.css", import.meta.url), "utf8");
  for (const k of Object.keys(tokens.color.light)) {
    assert.match(theme, new RegExp(`--color-${k}: var\\(--${k}\\);`), k);
  }
});

test("no Tailwind mapping refers to itself", () => {
  const theme = readFileSync(new URL("../dist/theme.css", import.meta.url), "utf8");
  for (const [, name, ref] of theme.matchAll(/(--[\w-]+): var\((--[\w-]+)\)/g)) {
    assert.notEqual(name, ref, `${name} is defined as var(${ref})`);
  }
});

test("density overrides name existing tokens and reach CSS and Dart", () => {
  const css = readFileSync(new URL("../dist/tokens.css", import.meta.url), "utf8");
  const dart = readFileSync(new URL("../../../flutter/thichhoc_ui/lib/src/tokens.g.dart", import.meta.url), "utf8");
  for (const [mode, groups] of Object.entries(tokens.density)) {
    const block = css.split(`[data-density="${mode}"] {`)[1]?.split("}")[0] ?? "";
    for (const [group, values] of Object.entries(groups)) {
      for (const [name, px] of Object.entries(values)) {
        assert.ok(name in tokens[group], `${mode}: ${group}.${name} is not a token`);
        assert.notEqual(px, tokens[group][name], `${mode}: ${group}.${name} overrides nothing`);
        const cssVar = group === "space" ? `--space-${name}` : `--${name}`;
        assert.match(block, new RegExp(`${cssVar}: ${px / 16}rem;`), `${mode}: ${cssVar}`);
      }
    }
    assert.match(dart, new RegExp(`static const ${mode} = ThDensityValues\\(`), mode);
  }
  // The hit target never shrinks.
  for (const groups of Object.values(tokens.density)) assert.ok(!("hit" in (groups.size ?? {})));
});

test("forced reduced motion zeroes every duration", () => {
  const css = readFileSync(new URL("../dist/tokens.css", import.meta.url), "utf8");
  const block = css.split('[data-motion="reduce"] {')[1].split("}")[0];
  for (const [k, v] of Object.entries(tokens.motion)) {
    if (typeof v === "number") assert.match(block, new RegExp(`--${k}: 0ms;`), k);
  }
});

/* ---------- print ---------- */

test("grey conversion: neutral stays put, colour becomes its luma", () => {
  assert.equal(grey("#ffffff"), "#ffffff");
  assert.equal(grey("#000000"), "#000000");
  assert.equal(grey("#808080"), "#808080");
  assert.equal(grey("#ff0000"), "#4c4c4c"); // 0.299 × 255
  assert.equal(grey("#ff0000", "luma709"), "#363636"); // 0.2126 × 255
});

test("grey contrast catches a pair that only colour keeps apart", () => {
  // Dark red on bright green: AA in colour, mud on a photocopy.
  assert.ok(contrast("#5e2529", "#30c923") >= 4.5);
  assert.ok(greyContrast("#5e2529", "#30c923") < 4.5);
});

test("every light contrast pair survives a black-and-white printer", () => {
  const src = JSON.parse(readFileSync(new URL("../src/tokens.json", import.meta.url), "utf8"));
  for (const [fg, bg, min] of src.contrast.pairs) {
    const r = greyContrast(tokens.color.light[fg], tokens.color.light[bg]);
    assert.ok(r >= min, `${fg} on ${bg}: ${r.toFixed(2)} in grey`);
  }
});

test("print tokens declare units and keep text at 9.5 pt or more", () => {
  for (const [k, p] of Object.entries(tokens.page)) {
    assert.equal(p.unit, "mm", k);
    assert.equal(p.margin.length, 4, k);
    assert.ok(p.margin.every((m) => m >= 0 && m * 2 < Math.min(p.width, p.height)), k);
  }
  for (const [k, v] of Object.entries(tokens.print)) assert.match(v.unit, /^(mm|pt)$/, k);
  for (const [k, v] of Object.entries(tokens.printText)) assert.ok(v.size >= 9.5, k);
  assert.equal(tokens.print.bleed.value, 3);
  // The slide page is 16:9.
  assert.ok(Math.abs(tokens.page.slide.width / tokens.page.slide.height - 16 / 9) < 1e-3);
});

test("print.css carries every page size and print text step", () => {
  const css = readFileSync(new URL("../dist/print.css", import.meta.url), "utf8");
  for (const [k, p] of Object.entries(tokens.page)) {
    assert.match(css, new RegExp(`--page-${k}-width: ${p.width}mm;`), k);
  }
  for (const [k, v] of Object.entries(tokens.printText)) {
    assert.match(css, new RegExp(`--pt-${k}: ${v.size}pt;`), k);
  }
  assert.doesNotMatch(css, /\d+px/, "print.css must not contain px");
});

test("the focus ring's inner colour meets 3:1 on every surface, in both schemes", () => {
  for (const scheme of ["light", "dark"]) {
    const c = tokens.color[scheme];
    for (const bg of ["paper", "paper-shade", "paper-card"]) {
      const r = contrast(c[tokens.focus.inner.color], c[bg]);
      assert.ok(r >= 3, `${scheme}: ${tokens.focus.inner.color} on ${bg} is ${r.toFixed(2)}:1`);
    }
  }
});

/* CIE L* of a #rrggbb colour: perceived lightness, 0–100. */
const lightness = (hex) => {
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 116 * (y > 216 / 24389 ? Math.cbrt(y) : ((24389 / 27) * y + 16) / 116) - 16;
};

test("dark surfaces step up visibly: paper → paper-shade → paper-card", () => {
  const d = tokens.color.dark;
  const ramp = ["paper", "paper-shade", "paper-card"].map((k) => [k, lightness(d[k])]);
  for (let i = 1; i < ramp.length; i++) {
    const step = ramp[i][1] - ramp[i - 1][1];
    assert.ok(step >= 4, `dark ${ramp[i - 1][0]} → ${ramp[i][0]} is ${step.toFixed(1)} L*, needs 4`);
  }
});
