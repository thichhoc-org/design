import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@thichhoc-org/tokens";
import * as pure from "../src/index.js";
import { lockupBox, lockupSvg, outlineText, projectLockupBox, projectLockupSvg } from "../node/index.js";

const BIN = fileURLToPath(new URL("../bin/thichhoc-brand.mjs", import.meta.url));
const size = (svg) => svg.match(/width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);

test("project lockup: the name, a bar, then the plain lockup unchanged", () => {
  const svg = projectLockupSvg({ project: "Đề thi" });
  const plain = lockupSvg();
  // The plain lockup's wordmark path is drawn inside the project lockup.
  const wordmark = plain.match(/<path transform="[^"]+" fill="[^"]+" d="([^"]+)"\/><\/svg>$/)[1];
  assert.ok(svg.includes(wordmark));
  assert.match(svg, /<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="[^"]+"\/>/);
  assert.ok(projectLockupBox("Đề thi").width > lockupBox().width);
});

test("project lockup: height is the tile's, so it sits beside a plain lockup at the same size", () => {
  const [, h] = size(projectLockupSvg({ project: "Đề thi", height: 32 }));
  assert.equal(h, 32);
  // Stacked marks rise above the tile: the box grows rather than clipping them.
  const tall = projectLockupBox("Ẩm thực Ấn Độ");
  assert.ok(tall.height > 200);
  const [, th] = size(projectLockupSvg({ project: "Ẩm thực Ấn Độ", height: 32 }));
  assert.ok(Math.abs(th - (tall.height * 32) / 200) < 0.01);
});

test("project lockup: themes colour the name, bar and wordmark like the plain lockup", () => {
  const light = projectLockupSvg({ project: "Đề thi" });
  const dark = projectLockupSvg({ project: "Đề thi", theme: "dark" });
  assert.equal(light.match(new RegExp(`fill="${tokens.color.light.ink}"`, "g")).length, 3);
  assert.equal(dark.match(new RegExp(`fill="${tokens.brand.petal}"`, "g")).length >= 3, true);
  assert.match(light, /clip-path=/);
  assert.doesNotMatch(dark, /clip-path=/);
  assert.throws(() => projectLockupSvg({ project: "Đề thi", theme: "blue" }), /theme/);
});

test("project lockup: the pure entry takes outlines and says where strings go", () => {
  const name = outlineText("Đề thi");
  assert.equal(pure.projectLockupSvg({ project: name }), projectLockupSvg({ project: "Đề thi" }));
  assert.throws(() => pure.projectLockupSvg({ project: "Đề thi" }), /@thichhoc-org\/brand\/node/);
  assert.throws(() => pure.projectLockupSvg({ project: {} }), /outlined line/);
  assert.throws(() => projectLockupSvg({ project: "   " }), /non-empty/);
  // NFD input (as some keyboards type it) outlines like NFC.
  assert.deepEqual(outlineText("Đề thi".normalize("NFD")), name);
  // Different names never share ids.
  const ids = (s) => s.match(/id="([^"]+)"/g);
  assert.notDeepEqual(ids(projectLockupSvg({ project: "Đề thi" })), ids(projectLockupSvg({ project: "Sách" })));
});

test("thichhoc-brand lockup writes both themes as SVG and PNG", () => {
  const out = mkdtempSync(join(tmpdir(), "brand-"));
  execFileSync(process.execPath, [BIN, "lockup", "Ẩm thực Ấn Độ", "--out", out, "--height", "96"], { stdio: "pipe" });
  assert.deepEqual(readdirSync(out).sort(), [
    "lockup-am-thuc-an-do-dark.png",
    "lockup-am-thuc-an-do-dark.svg",
    "lockup-am-thuc-an-do-light.png",
    "lockup-am-thuc-an-do-light.svg",
  ]);
  const png = readFileSync(join(out, "lockup-am-thuc-an-do-light.png"));
  const box = projectLockupBox("Ẩm thực Ấn Độ");
  assert.equal(png.readUInt32BE(16), Math.round((box.width * 96) / 200));
  assert.throws(() => execFileSync(process.execPath, [BIN, "lockup"], { stdio: "pipe" }), /usage/);
});
