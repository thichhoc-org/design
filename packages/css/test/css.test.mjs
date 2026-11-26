import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { minify } from "../scripts/build.mjs";

const pkg = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p) => readFileSync(pkg(p), "utf8");
const dep = (spec) => readFileSync(fileURLToPath(import.meta.resolve(spec)), "utf8");

const srcFiles = readdirSync(pkg("src")).filter((f) => f.endsWith(".css"));
const src = Object.fromEntries(srcFiles.map((f) => [f, read(`src/${f}`)]));
const allSrc = Object.values(src).join("\n");
const tokensCss = dep("@thichhoc-org/tokens/tokens.css");
const tokens = JSON.parse(dep("@thichhoc-org/tokens/tokens.json"));
const demo = read("demo/index.html");

/* Comments and quoted strings (data: URIs) are not design values. */
const stripNoise = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');

test("dist/ is what src/ and the tokens generate, within budget", () => {
  execFileSync(process.execPath, [pkg("scripts/build.mjs"), "--check"], { stdio: "pipe" });
});

test("every var(--x) used in src/ is a token or declared in src/", () => {
  const declared = new Set([...`${tokensCss}\n${allSrc}`.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  // next/font hooks: optional by design, they always carry a fallback.
  const optional = new Set(["--font-display-face", "--font-body-face", "--font-mono-face"]);
  for (const [file, css] of Object.entries(src)) {
    for (const [, name] of stripNoise(css).matchAll(/var\(\s*(--[\w-]+)/g)) {
      assert.ok(declared.has(name) || optional.has(name), `src/${file}: var(${name}) is not defined anywhere`);
    }
  }
});

test("src/ holds no design values: no colour literals, px only for hairline strokes", () => {
  for (const [file, css] of Object.entries(src)) {
    const code = stripNoise(css);
    const hex = code.match(/#[0-9a-f]{3,8}\b/gi);
    assert.equal(hex, null, `src/${file}: raw colour ${hex}`);
    const fn = code.match(/\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi);
    assert.equal(fn, null, `src/${file}: raw colour function ${fn}`);
    const named = code.match(/:\s*[^;{}]*\b(white|black|gr[ae]y|red|green|blue)\b/gi);
    assert.equal(named, null, `src/${file}: named colour in ${named}`);
    // 1–3px are stroke widths (borders, outlines); anything
    // larger is a size and must come from a token (rem via --space-unit etc.).
    for (const [px] of code.matchAll(/-?\d*\.?\d+px\b/g)) {
      assert.ok(["1px", "2px", "3px", "-1px", "-3px"].includes(px), `src/${file}: raw size ${px}`);
    }
    const ms = code.match(/\b\d*\.?\d+m?s\b/g)?.filter((d) => d !== "0.01ms");
    assert.equal(ms?.length ?? 0, 0, `src/${file}: raw duration ${ms}`);
  }
});

test("breakpoints come from tokens.json", () => {
  const dist = read("dist/thichhoc.css");
  assert.doesNotMatch(dist, /--bp-/);
  assert.match(dist, new RegExp(`width < ${tokens.breakpoint.sm / 16}rem`));
});

test("the demo shows every th-* class, and uses no class that does not exist", () => {
  const defined = new Set([...allSrc.matchAll(/\.(th-[\w-]+)/g)].map((m) => m[1]));
  const used = new Set();
  for (const [, list] of demo.matchAll(/class="([^"]*)"/g)) {
    for (const c of list.split(/\s+/)) if (c.startsWith("th-")) used.add(c);
  }
  const missing = [...defined].filter((c) => !used.has(c));
  assert.deepEqual(missing, [], `classes not shown in demo/index.html: ${missing.join(", ")}`);
  const unknown = [...used].filter((c) => !defined.has(c));
  assert.deepEqual(unknown, [], `demo uses undefined classes: ${unknown.join(", ")}`);
});

/* Colour pairs this stylesheet puts text on that tokens' contrast.pairs does
   not already cover. Checked in both schemes. */
test("text pairs chosen by the components meet WCAG AA in both schemes", () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const pairs = [
    // solid badges and the danger button
    ["on-accent", "success"], ["on-accent", "warning"], ["on-accent", "danger"], ["on-accent", "ink-soft"],
    // banner title and body on each tone's soft fill
    ...["accent-soft", "success-soft", "warning-soft", "danger-soft"].flatMap((bg) => [["ink", bg], ["ink-soft", bg]]),
    // badge soft neutral, input text and placeholders
    ["ink-soft", "paper-shade"], ["ink", "paper-card"], ["ink-faint", "paper-card"],
    // the "!" disc of .th-error
    ["paper-card", "danger"],
  ];
  for (const scheme of ["light", "dark"]) {
    const c = tokens.color[scheme];
    for (const [fg, bg] of pairs) {
      const r = ratio(c[fg], c[bg]);
      assert.ok(r >= 4.5, `${scheme}: ${fg} on ${bg} is ${r.toFixed(2)}:1`);
    }
  }
});

test("the extra bundle holds every non-core source, without the tokens", async () => {
  const { CORE, SOURCES } = await import("../scripts/build.mjs");
  const core = read("dist/thichhoc.css");
  const extra = read("dist/thichhoc-extra.css");
  for (const [file] of SOURCES) {
    const marker = `/* ---- src/${file} ---- */`;
    assert.equal(core.includes(marker), CORE.has(file), `${file} in thichhoc.css`);
    assert.equal(extra.includes(marker), !CORE.has(file), `${file} in thichhoc-extra.css`);
  }
  assert.doesNotMatch(extra, /--color-paper:/, "extra must not repeat the tokens");
  assert.doesNotMatch(read("dist/thichhoc-extra.min.css"), /--bp-/);
});

test("minify keeps strings and selector spaces intact", () => {
  const css = `a :hover , b{ content: "a  ,  b" ; width: calc(1px + 2px) ;}\n/* gone */`;
  assert.equal(minify(css), `a :hover,b{content:"a  ,  b";width:calc(1px + 2px)}`);
  const full = read("dist/thichhoc.css");
  const min = read("dist/thichhoc.min.css");
  const count = (s, ch) => stripNoise(s).split(ch).length;
  assert.equal(count(min, "{"), count(full, "{"));
  assert.equal(count(min, "}"), count(full, "}"));
});
