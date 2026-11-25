import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tokens } from "@thichhoc-org/tokens";
import {
  daisySvg,
  squareSvg,
  roundedSvg,
  foregroundSvg,
  monochromeSvg,
  lockupSvg,
  lockupBox,
  ogCardSvg,
  motifSvg,
} from "../src/index.js";

const PKG = new URL("..", import.meta.url);
const ALL = () => [
  daisySvg(),
  squareSvg(),
  roundedSvg(),
  foregroundSvg(),
  monochromeSvg(),
  lockupSvg(),
  lockupSvg({ theme: "dark", domain: true }),
  ogCardSvg(),
  motifSvg(),
];

test("committed assets and outlines are in sync with src/ (generate --check)", () => {
  execFileSync(process.execPath, ["scripts/generate.mjs", "--check"], { cwd: PKG, stdio: "pipe" });
});

test("every drawing is one well-formed <svg> element with a viewBox and size", () => {
  for (const svg of ALL()) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[\d. ]+" width="[\d.]+" height="[\d.]+"/);
    assert.ok(svg.endsWith("</svg>"));
    assert.equal(svg.match(/<svg/g).length, 1);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  }
});

test("colours come from brand tokens only", () => {
  const allowed = new Set([...Object.values(tokens.brand), tokens.color.light.ink, tokens.color.light["accent-soft"]]);
  for (const svg of ALL()) {
    for (const hex of svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) {
      assert.ok(allowed.has(hex.toLowerCase()), `${hex} is not a token colour`);
    }
  }
});

test("no <text>: type is outlined so renders never depend on installed fonts", () => {
  for (const svg of ALL()) assert.doesNotMatch(svg, /<text/);
});

test("ids are deterministic per call and differ between different drawings", () => {
  assert.equal(roundedSvg(64), roundedSvg(64));
  const idsOf = (svg) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const a = idsOf(roundedSvg(64));
  const b = idsOf(roundedSvg(128));
  assert.ok(a.length >= 3);
  for (const id of a) assert.ok(!b.includes(id), `${id} collides between two sizes`);
  // Every url(#…) reference resolves inside its own SVG.
  for (const svg of ALL()) {
    const ids = new Set(idsOf(svg));
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(ref), `dangling url(#${ref})`);
  }
});

test("an explicit idSuffix is used and sanitised", () => {
  const svg = squareSvg(32, { idSuffix: ":r1:" });
  assert.match(svg, /id="th-shadow-r1"/);
});

test("title makes the drawing an accessible image; without it there are no a11y attributes", () => {
  assert.match(roundedSvg(32, { title: "thichhoc <logo>" }), /role="img" aria-label="thichhoc &lt;logo&gt;"><title>thichhoc &lt;logo&gt;<\/title>/);
  assert.doesNotMatch(roundedSvg(32), /role=|aria-/);
});

test("lockup: defaults to thichhoc.com; width follows the aspect ratio; the short wordmark is narrower", () => {
  const plain = lockupBox();
  const short = lockupBox({ domain: false });
  assert.deepEqual(plain, lockupBox({ domain: true }));
  assert.equal(plain.height, 200);
  assert.ok(short.width < plain.width);
  const svg = lockupSvg({ height: 50 });
  const [, w, h] = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.equal(Number(h), 50);
  assert.ok(Math.abs(Number(w) - (plain.width * 50) / 200) < 0.01);
  assert.throws(() => lockupSvg({ theme: "blue" }), /theme/);
});

test("light lockup uses ink type on the teal tile; dark uses petal type and no tile", () => {
  const light = lockupSvg();
  const dark = lockupSvg({ theme: "dark" });
  assert.match(light, new RegExp(`fill="${tokens.color.light.ink}"`));
  assert.match(light, /clip-path=/);
  assert.doesNotMatch(dark, /clip-path=/);
  assert.match(dark, new RegExp(`<path transform="[^"]+" fill="${tokens.brand.petal}"`));
});

test("OG card is exactly format.og", () => {
  const { width, height } = tokens.format.og;
  assert.match(ogCardSvg(), new RegExp(`viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"`));
});

test("bad sizes throw instead of drawing NaN", () => {
  assert.throws(() => squareSvg(0));
  assert.throws(() => roundedSvg(-1));
  assert.throws(() => daisySvg(Number.NaN));
});

/* ---- committed rasters: dimensions and alpha, read from the PNG header ---- */
const png = (rel) => readFileSync(new URL(`../assets/${rel}`, import.meta.url));
const ihdr = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colourType: buf[25] });

test("iOS icons, apple-touch-icon and store icons are opaque RGB at their exact size", () => {
  const stamp = JSON.parse(png("stamp.json"));
  const opaque = Object.keys(stamp.outputs).filter((p) =>
    /^ios\/|apple-touch|play-store|maskable|og-card/.test(p),
  );
  assert.ok(opaque.length >= 18);
  for (const p of opaque) {
    const h = ihdr(png(p));
    assert.equal(h.colourType, 2, `${p} has an alpha channel`);
    const m = p.match(/(\d+(?:\.\d+)?)x\1@(\d)x/);
    if (m) assert.equal(h.width, Math.round(Number(m[1]) * Number(m[2])), p);
  }
});

test("favicon.ico holds 16, 32 and 48 px PNGs", () => {
  const ico = png("web/favicon.ico");
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
  assert.deepEqual([0, 1, 2].map((i) => ico[6 + 16 * i]), [16, 32, 48]);
});

test("Android: every density has legacy, foreground and monochrome at the right size", () => {
  const sizes = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
  for (const [d, [legacy, fg]] of Object.entries(sizes)) {
    assert.equal(ihdr(png(`android/res/mipmap-${d}/ic_launcher.png`)).width, legacy);
    assert.equal(ihdr(png(`android/res/mipmap-${d}/ic_launcher_foreground.png`)).width, fg);
    assert.equal(ihdr(png(`android/res/mipmap-${d}/ic_launcher_monochrome.png`)).width, fg);
  }
  const xml = png("android/res/values/ic_launcher_background.xml").toString();
  assert.match(xml, new RegExp(tokens.brand.teal));
});

test("every committed font matches fonts.json and has its licence", () => {
  execFileSync(process.execPath, ["scripts/generate.mjs", "--check"], { cwd: PKG, stdio: "pipe" });
  const fonts = JSON.parse(readFileSync(new URL("../fonts/fonts.json", import.meta.url), "utf8"));
  for (const f of Object.values(fonts.files)) {
    assert.match(readFileSync(new URL(`../fonts/${f.license}`, import.meta.url), "utf8"), /SIL OPEN FONT LICENSE/i);
  }
});
