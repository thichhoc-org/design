/* ============================================================
   @thichhoc-org/brand/node — everything in the main entry, plus what
   needs the font files: a project lockup from a plain string.

   Node only (reads fonts/ with fontkit). In a browser bundle, outline the
   name at build time (`thichhoc-brand lockup`) or ship the SVG/PNG file.
   ============================================================ */
import * as pure from "../src/index.js";
import { WORDMARK_TYPE, outline } from "./outline.js";

export * from "../src/index.js";
export { OUTLINE_SIZE, WORDMARK_TYPE } from "./outline.js";

/** `text` set like the wordmark (or another committed face), as outlines. */
export function outlineText(text, setting = WORDMARK_TYPE) {
  if (typeof text !== "string" || text.trim() === "") {
    throw new TypeError(`[@thichhoc-org/brand] text must be a non-empty string`);
  }
  return outline({ ...setting, text: text.trim().normalize("NFC") });
}

const asOutlines = (project) => (typeof project === "string" ? outlineText(project) : project);

/** "<project> | [daisy] thichhoc.com", with `project` as a plain string. */
export function projectLockupSvg(options = {}) {
  return pure.projectLockupSvg({ ...options, project: asOutlines(options.project) });
}

/** The project lockup's native box, with `project` as a plain string. */
export function projectLockupBox(project) {
  return pure.projectLockupBox(asOutlines(project));
}
