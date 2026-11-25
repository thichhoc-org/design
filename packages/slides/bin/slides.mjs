#!/usr/bin/env node
/* ============================================================
   thichhoc-slides — a Markdown deck → HTML deck, PDF, PNG; the PPTX template.

     thichhoc-slides build <deck.md> [-o dir]     the HTML deck (index.html + assets/)
     thichhoc-slides pdf   <deck.md> [-o file]    one page per slide
             [--no-answers]  exercises print without their answer page
             [--date <iso>]  stamp a creation date (default none: same bytes every time)
     thichhoc-slides png   <deck.md> [-o dir|file] [--slide 3,7] [--question]
                                                  1920 × 1080 PNGs (default: every slide)
     thichhoc-slides pptx  [-o file]              the PowerPoint / Google Slides template

   Images the deck links are read from the deck's directory; nothing is
   fetched from the network.
   ============================================================ */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { DeckError, buildDeck, buildPptx, loadDeck, openExporter } from "../src/index.js";

const USAGE = `usage: thichhoc-slides build <deck.md> [-o dir]
       thichhoc-slides pdf <deck.md> [-o file.pdf] [--no-answers] [--date 2026-11-26]
       thichhoc-slides png <deck.md> [-o dir|file.png] [--slide 3,7] [--question]
       thichhoc-slides pptx [-o file.pptx]`;

const args = process.argv.slice(2);
const flag = (...names) => {
  const i = args.findIndex((a) => names.includes(a));
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};
const option = (...names) => {
  const i = args.findIndex((a) => names.includes(a));
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined) fail(`${args[i]} needs a value`);
  args.splice(i, 2);
  return v;
};
function fail(msg) {
  console.error(`${msg}\n${USAGE}`);
  process.exit(2);
}

if (flag("-h", "--help") || !args.length) {
  console.log(USAGE);
  process.exit(args.length ? 0 : 2);
}
const command = args.shift();
const out = option("-o", "--out");
const slideList = option("--slide", "--slides");
const date = option("--date");
const noAnswers = flag("--no-answers");
const question = flag("--question");
if (date && Number.isNaN(Date.parse(date))) fail(`--date: "${date}" is not a date`);

// pnpm --filter runs scripts inside the package; INIT_CWD is where the user typed.
const base = process.env.INIT_CWD ?? process.cwd();
const find = (p) => {
  for (const c of [resolve(base, p), resolve(process.cwd(), p)]) if (existsSync(c)) return c;
  fail(`${p}: no such file (looked in ${base})`);
};
const rel = (p) => relative(base, p) || ".";

async function main() {
  if (command === "pptx") {
    if (args.length) fail(`unknown argument: ${args[0]}`);
    const file = resolve(base, out ?? "thichhoc-slides.pptx");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, await buildPptx());
    console.log(`✓ ${rel(file)}  master + layouts`);
    return;
  }
  if (!["build", "pdf", "png"].includes(command)) fail(`unknown command "${command}"`);
  if (args.length !== 1 || args[0].startsWith("-")) fail(args.length ? `unknown argument: ${args.find((a) => a.startsWith("-")) ?? args[1]}` : "no deck file");
  const input = find(args[0]);
  const stem = basename(input, extname(input));
  const { deck, baseDir } = loadDeck(input);

  if (command === "build") {
    const dir = resolve(base, out ?? join(dirname(input), `${stem}-html`));
    const files = buildDeck(deck, { outDir: dir, baseDir });
    console.log(`✓ ${rel(join(dir, "index.html"))}  ${deck.slides.length} slides, ${files.length} files — open it, press ? for the keys`);
    return;
  }

  const ex = await openExporter();
  try {
    if (command === "pdf") {
      const file = resolve(base, out ?? join(dirname(input), `${stem}.pdf`));
      const { pdf, pages } = await ex.pdf(deck, { baseDir, answers: !noAnswers, date: date ? new Date(date) : undefined });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, pdf);
      console.log(`✓ ${rel(file)}  ${deck.slides.length} slides, ${pages} pages`);
    } else {
      const wanted = slideList ? slideList.split(",").map((s) => Number(s.trim())) : deck.slides.map((s) => s.index);
      if (wanted.some((n) => !Number.isInteger(n))) fail(`--slide: "${slideList}" is not a list of slide numbers`);
      const single = out && out.endsWith(".png");
      if (single && wanted.length !== 1) fail("-o file.png needs exactly one --slide");
      const dir = single ? dirname(resolve(base, out)) : resolve(base, out ?? join(dirname(input), `${stem}-png`));
      mkdirSync(dir, { recursive: true });
      for (const n of wanted) {
        const file = single ? resolve(base, out) : join(dir, `${String(n).padStart(2, "0")}.png`);
        writeFileSync(file, await ex.png(deck, n, { baseDir, step: question ? 0 : undefined }));
        console.log(`✓ ${rel(file)}  slide ${n}, 1920 × 1080`);
      }
    }
  } finally {
    await ex.close();
  }
}

try {
  await main();
} catch (e) {
  if (e instanceof DeckError || e?.name === "PrintError") {
    console.error(`✗ ${args[0] ?? command}:\n  ${(e.problems ?? [e.message]).join("\n  ")}`);
    process.exit(1);
  }
  throw e;
}
