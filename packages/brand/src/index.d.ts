/* Types for @thichhoc-org/brand. Every function returns a complete, standalone
   <svg> string (no XML prolog) that can be inlined into HTML, written to a
   file or rasterised. */

/** Options every drawing accepts. */
export interface IdOptions {
  /** Suffix for the ids inside the SVG's <defs>. Defaults to a hash of the
   *  call's parameters (deterministic, SSR-safe). Pass e.g. React's useId()
   *  when the same drawing is inlined more than once and the first copy may be
   *  hidden (display:none breaks references into it). */
  idSuffix?: string;
  /** Accessible name. When set the SVG gets role="img", aria-label and a
   *  <title>; when omitted it carries no accessibility attributes. */
  title?: string;
}

export interface TileOptions extends IdOptions {
  /** Daisy diameter as a share of the side. Default 0.8 (square, rounded),
   *  0.58 (foreground, monochrome). */
  fraction?: number;
}

/** The bare daisy on a transparent square, with room for its shadow. */
export function daisySvg(size?: number, options?: IdOptions & { shadow?: boolean }): string;
/** Teal to the edges: iOS, App Store, apple-touch-icon, PWA maskable (fraction 0.66). */
export function squareSvg(size?: number, options?: TileOptions): string;
/** The rounded teal tile: site header, favicon, PWA "any", legacy Android. */
export function roundedSvg(size?: number, options?: TileOptions): string;
/** Transparent daisy inside the Android adaptive-icon safe circle. */
export function foregroundSvg(size?: number, options?: TileOptions): string;
/** One-colour daisy (Android themed icon, one-ink print). Colour defaults to currentColor. */
export function monochromeSvg(size?: number, options?: TileOptions & { color?: string }): string;

export type LockupTheme = "light" | "dark";
export interface LockupOptions extends IdOptions {
  /** "light": teal tile + ink type, for light surfaces. "dark": bare daisy +
   *  petal type, for dark or teal surfaces. Default "light". */
  theme?: LockupTheme;
  /** true: wordmark "thichhoc.com", the brand name. false: the short
   *  "thichhoc", only where the full name cannot fit. Default true. */
  domain?: boolean;
  /** Rendered height in px; width follows the aspect ratio. Default 64. */
  height?: number;
}
/** The primary logo: the daisy beside the wordmark (type as outlines). */
export function lockupSvg(options?: LockupOptions): string;
/** The lockup's native box (height 200), for its aspect ratio. */
export function lockupBox(options?: { domain?: boolean }): { width: number; height: number };

/** A line of type as SVG path data at font size `size`: y-down, baseline at
 *  y = 0. `outlineText` in "@thichhoc-org/brand/node" makes one. */
export interface OutlinedText {
  text?: string;
  size: number;
  advance?: number;
  xHeight?: number;
  capHeight?: number;
  /** Ink box, for layout. */
  ink: { x0: number; y0: number; x1: number; y1: number };
  d: string;
}
export interface ProjectLockupOptions extends IdOptions {
  /** The project's name as outlines. "@thichhoc-org/brand/node" also takes a string. */
  project: OutlinedText;
  /** As lockupSvg. Default "light". */
  theme?: LockupTheme;
  /** The tile's height in px (the drawing is taller only when stacked
   *  Vietnamese marks rise above it); width follows. Default 64. */
  height?: number;
}
/** "<project> | [daisy] thichhoc.com": the logo of a project without its own. */
export function projectLockupSvg(options: ProjectLockupOptions): string;
/** The project lockup's native box (tile height 200), for its aspect ratio. */
export function projectLockupBox(project: OutlinedText): { width: number; height: number };

/** The fallback Open Graph card, 1200 × 630 native; `width` scales it. */
export function ogCardSvg(options?: IdOptions & { width?: number }): string;

/** The daisy as a one-colour line drawing, for decoration only — never as the logo. */
export function motifSvg(
  size?: number,
  options?: IdOptions & { color?: string; strokeWidth?: number; centre?: boolean },
): string;

/** One petal, pointing up, in native units (tip at y = -362). */
export const PETAL_PATH: string;
/** The daisy's native diameter (724 units). */
export const NATIVE_DIAMETER: number;
/** Corner radius of the rounded tile as a share of its side (0.2237). */
export const SQUIRCLE_RATIO: number;

/** The operating company, as registered (from thichhoc.com's legal page). */
export interface Company {
  name: string;
  shortName: string;
  abbreviation: string;
  taxId: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  representative: { name: string; title: string };
}
export const COMPANY: Readonly<Company>;
/** "0862118531" → "0862 118 531" (Vietnamese mobile grouping). Other lengths stay as written. */
export function formatPhone(phone: string): string;
