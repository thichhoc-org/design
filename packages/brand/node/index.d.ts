/* Types for @thichhoc-org/brand/node: the main entry, plus what needs the
   font files (Node only). */
import type { IdOptions, LockupTheme, OutlinedText } from "../src/index.js";

export * from "../src/index.js";

/** A face and its setting, from the committed fonts (fonts/fonts.json). */
export interface TypeSetting {
  /** A key of fonts.json `files`: "display", "body-regular", … */
  face: string;
  /** Variable-font axes, e.g. { wght: 600, opsz: 24, wdth: 100 }. */
  variation?: Record<string, number>;
  /** Letter spacing in em. */
  tracking: number;
}
/** The wordmark's setting: Bricolage Grotesque 600, tracking −0.02 em. */
export const WORDMARK_TYPE: Readonly<TypeSetting>;
/** The font size every outline is set at (its path is in per cent of it). */
export const OUTLINE_SIZE: number;

/** `text` (trimmed, NFC) as outlines, set like the wordmark unless `setting` says otherwise. */
export function outlineText(text: string, setting?: TypeSetting): OutlinedText;

export interface ProjectLockupOptions extends IdOptions {
  /** The project's name, e.g. "Đề thi", or its outlines. */
  project: string | OutlinedText;
  theme?: LockupTheme;
  /** The tile's height in px. Default 64. */
  height?: number;
}
/** "<project> | [daisy] thichhoc.com", from a plain string. */
export function projectLockupSvg(options: ProjectLockupOptions): string;
/** The project lockup's native box (tile height 200). */
export function projectLockupBox(project: string | OutlinedText): { width: number; height: number };
