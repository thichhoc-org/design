// Ships src/styles.css next to the compiled components, so its `@source "./"`
// points Tailwind at dist/ in the consumer's node_modules.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(root, "dist"), { recursive: true });
copyFileSync(join(root, "src/styles.css"), join(root, "dist/styles.css"));
