#!/usr/bin/env node
/* ============================================================
   office.mjs — write the Word templates into office/, or check them.

     node scripts/office.mjs          rebuild office/*.docx
     node scripts/office.mjs --check  rebuild in memory and compare bytes
                                      (the build is deterministic and needs
                                      no browser)
   ============================================================ */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOfficeTemplates } from "../src/office.js";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "office");
const built = await buildOfficeTemplates();
if (process.argv.includes("--check")) {
  const errors = [];
  for (const [name, bytes] of Object.entries(built)) {
    const file = join(DIR, name);
    if (!existsSync(file)) errors.push(`office/${name} is missing`);
    else if (Buffer.compare(readFileSync(file), Buffer.from(bytes)) !== 0) errors.push(`office/${name} differs from what the tokens and templates build`);
  }
  for (const f of readdirSync(DIR)) if (f.endsWith(".docx") && !built[f]) errors.push(`office/${f} is not generated — delete it`);
  if (errors.length) {
    console.error(`@thichhoc-org/documents: Word templates out of date — run \`pnpm --filter @thichhoc-org/documents office\`:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`@thichhoc-org/documents: ${Object.keys(built).length} Word templates match the tokens.`);
} else {
  for (const [name, bytes] of Object.entries(built)) {
    writeFileSync(join(DIR, name), bytes);
    console.log(`✓ office/${name}  ${(bytes.length / 1024).toFixed(0)} KB`);
  }
}
