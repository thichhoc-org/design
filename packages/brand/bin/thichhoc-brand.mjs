#!/usr/bin/env node
/* ============================================================
   thichhoc-brand — brand files that depend on a name only an app knows.

     thichhoc-brand lockup "<project>" [--out <dir>] [--height <px>]

   Writes the project lockup "<project> | [daisy] thichhoc.com" in both
   themes, as SVG (type as outlines) and as PNG:

     lockup-<slug>-light.svg   lockup-<slug>-light.png
     lockup-<slug>-dark.svg    lockup-<slug>-dark.png

   --out     directory to write into (default: the current one)
   --height  the PNG's tile height in px (default 256, as png/lockup-*.png;
             use 96 for an email header, 3 × the 32 px email logo)

   PNG needs @resvg/resvg-js (an optional peer dependency).
   ============================================================ */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { projectLockupSvg } from "../node/index.js";

const USAGE = `usage: thichhoc-brand lockup "<project>" [--out <dir>] [--height <px>]`;
const die = (msg) => {
  console.error(msg);
  process.exit(1);
};

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  const v = args[i + 1];
  if (v === undefined || v.startsWith("--")) die(`${name} needs a value\n${USAGE}`);
  args.splice(i, 2);
  return v;
};
const outDir = resolve(option("--out", "."));
const height = Number(option("--height", "256"));
if (!(Number.isInteger(height) && height > 0)) die(`--height must be a positive whole number of px\n${USAGE}`);

const [command, project, ...rest] = args;
if (command !== "lockup" || !project || rest.length) die(USAGE);

/** "Ẩm thực Ấn Độ" → "am-thuc-an-do", for file names. */
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "project";

let Resvg;
try {
  ({ Resvg } = await import("@resvg/resvg-js"));
} catch {
  die(`PNG output needs @resvg/resvg-js: npm install --save-dev @resvg/resvg-js@2.6.2`);
}

mkdirSync(outDir, { recursive: true });
const name = `lockup-${slug(project)}`;
for (const theme of ["light", "dark"]) {
  const svg = projectLockupSvg({ project, theme, height: 200 });
  const png = projectLockupSvg({ project, theme, height });
  const width = Number(png.match(/ width="([\d.]+)"/)[1]);
  writeFileSync(join(outDir, `${name}-${theme}.svg`), svg);
  const raster = new Resvg(png, {
    fitTo: { mode: "width", value: Math.round(width) },
    font: { loadSystemFonts: false },
    shapeRendering: 2,
  }).render();
  writeFileSync(join(outDir, `${name}-${theme}.png`), raster.asPng());
  console.log(`${join(outDir, `${name}-${theme}`)}.{svg,png}  ${raster.width}×${raster.height}`);
}
