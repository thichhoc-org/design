#!/usr/bin/env node
/* ============================================================
   version.mjs — one version for the whole design system.

     node scripts/version.mjs set 0.2.0     write it into every package.json
                                            and every Flutter pubspec.yaml
     node scripts/version.mjs check 0.2.0   fail unless every package already
                                            has it (the publish workflow runs
                                            this with the tag, v0.2.0 → 0.2.0)
     node scripts/version.mjs check         fail unless all packages agree

   All packages move together: an app pins one version of the design system,
   never a mix of @thichhoc-org/ui 0.3 and @thichhoc-org/tokens 0.2. See
   docs/architecture.md "Distribution".
   ============================================================ */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [mode, wanted] = process.argv.slice(2);
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

if (!["set", "check"].includes(mode) || (mode === "set" && !wanted) || (wanted && !SEMVER.test(wanted))) {
  console.error("usage: node scripts/version.mjs set <x.y.z> | check [x.y.z]");
  process.exit(2);
}

const npm = readdirSync(join(ROOT, "packages"))
  .map((d) => join(ROOT, "packages", d, "package.json"))
  .filter(existsSync);
const pub = readdirSync(join(ROOT, "flutter"))
  .map((d) => join(ROOT, "flutter", d, "pubspec.yaml"))
  .filter(existsSync);
const PUB_VERSION = /^version:\s*(\S+)\s*$/m;

const found = [
  ...npm.map((file) => ({ file, version: JSON.parse(readFileSync(file, "utf8")).version })),
  ...pub.map((file) => ({ file, version: readFileSync(file, "utf8").match(PUB_VERSION)?.[1] })),
];

if (mode === "set") {
  for (const file of npm) {
    const pkg = JSON.parse(readFileSync(file, "utf8"));
    pkg.version = wanted;
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
  }
  for (const file of pub) writeFileSync(file, readFileSync(file, "utf8").replace(PUB_VERSION, `version: ${wanted}`));
  console.log(`version ${wanted}: ${npm.length} npm packages, ${pub.length} Flutter packages`);
} else {
  const target = wanted ?? found[0]?.version;
  const wrong = found.filter((f) => f.version !== target);
  for (const f of wrong) console.error(`${f.file.slice(ROOT.length + 1)}: ${f.version}, expected ${target}`);
  if (wrong.length) process.exit(1);
  console.log(`version ${target}: all ${found.length} packages agree`);
}
