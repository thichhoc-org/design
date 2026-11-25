import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tokens } from "../dist/index.js";
import { contrast } from "../scripts/contrast.mjs";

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
