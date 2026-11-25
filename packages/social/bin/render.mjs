#!/usr/bin/env node
/* ============================================================
   render.mjs — spec files → PNGs.

     pnpm --filter @thichhoc-org/social render <spec.json|spec.md>... [options]

     --out <dir>   write the PNGs there (default: next to each spec)
     --safe        ALSO write <name>.safe.png with the platform's unsafe
                   edges drawn on top (for previewing, never for posting)
     --html        ALSO write <name>.html (open it in a browser to tweak;
                   fonts are linked to the package's files)

   A spec with `slides` renders <name>-1.png, <name>-2.png, …
   Relative paths are resolved from the directory you ran pnpm in.
   ============================================================ */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FONTS_DIR, buildHtml } from "../src/html.js";
import { expandSpec, parseSpec } from "../src/spec.js";
import { openRenderer } from "../src/render.js";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};
const option = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const safe = flag("--safe");
const html = flag("--html");
const outDir = option("--out");
if (!args.length || args.some((a) => a.startsWith("--"))) {
  console.error("usage: render <spec.json|spec.md>... [--out <dir>] [--safe] [--html]");
  process.exit(2);
}

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const find = (p) => {
  for (const c of [resolve(base, p), resolve(process.cwd(), p)]) if (existsSync(c)) return c;
  throw new Error(`${p}: no such file (looked in ${base})`);
};

const renderer = await openRenderer();
let failed = 0;
try {
  for (const arg of args) {
    const file = find(arg);
    const name = basename(file, extname(file));
    const dir = outDir ? resolve(base, outDir) : dirname(file);
    mkdirSync(dir, { recursive: true });
    let slides;
    try {
      slides = expandSpec(await parseSpec(readFileSync(file, "utf8"), file), relative(base, file));
    } catch (e) {
      console.error(`✗ ${e.message}`);
      failed++;
      continue;
    }
    for (const spec of slides) {
      const stem = slides.length > 1 ? `${name}-${spec.slide.index}` : name;
      try {
        const { png, fit } = await renderer.render(spec);
        writeFileSync(join(dir, `${stem}.png`), png);
        if (safe) writeFileSync(join(dir, `${stem}.safe.png`), (await renderer.render(spec, { safeOverlay: true })).png);
        if (html) {
          const fontBase = `${pathToFileURL(FONTS_DIR).href}/`;
          writeFileSync(join(dir, `${stem}.html`), buildHtml(spec, { fontBase, safeOverlay: safe }));
        }
        console.log(`✓ ${relative(base, join(dir, `${stem}.png`))}  ${spec.format}${fit < 1 ? `  (text at ${Math.round(fit * 100)}%)` : ""}`);
      } catch (e) {
        console.error(`✗ ${stem}: ${e.message.split("\n").join(`\n  `)}`);
        failed++;
      }
    }
  }
} finally {
  await renderer.close();
}
process.exit(failed ? 1 : 0);
