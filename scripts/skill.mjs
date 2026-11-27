#!/usr/bin/env node
/* ============================================================
   skill.mjs — keep the agent skill in step with the repo.

     node scripts/skill.mjs check

   skills/thichhoc-design/SKILL.md is how an agent working in an
   app learns that a package exists. It fails here when a package
   is not named in it, or when a path it tells agents to read is
   gone.
   ============================================================ */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = "skills/thichhoc-design/SKILL.md";
const text = readFileSync(join(ROOT, SKILL), "utf8");
const problems = new Set();

for (const dir of readdirSync(join(ROOT, "packages"))) {
  const file = join(ROOT, "packages", dir, "package.json");
  if (!existsSync(file)) continue;
  const { name, private: isPrivate } = JSON.parse(readFileSync(file, "utf8"));
  if (!isPrivate && !text.includes(`\`${name}\``)) problems.add(`${name} is not named`);
}
if (!text.includes("`thichhoc_ui`")) problems.add("thichhoc_ui is not named");

for (const [, path] of text.matchAll(/`((?:docs|packages)\/[^`<>*]+?\.(?:md|js|ts))`/g)) {
  if (!existsSync(join(ROOT, path))) problems.add(`${path} does not exist`);
}

if (problems.size) {
  console.error(`${SKILL}:\n  ${[...problems].join("\n  ")}`);
  process.exit(1);
}
console.log(`${SKILL}: every package is named and every path exists.`);
