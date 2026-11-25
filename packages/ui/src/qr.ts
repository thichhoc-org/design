/*
 * The QR code drawing shared by QRCode, its SVG / PNG export and the tests (#34). Encoding by uqr (MIT), error
 * correction H; the daisy is @thichhoc-org/brand's rounded tile (generated into qr-logo.g.ts), never redrawn here.
 * Flutter's ThQRCode draws the same matrix and the same geometry. Spec: docs/components/qr-code.md.
 */
import { tokens } from "@thichhoc-org/tokens";
import { encode } from "uqr";

import { QR_LOGO_SVG } from "./qr-logo.g.js";

/** Light modules around the code, in modules: the standard's 4. */
export const QR_QUIET_ZONE = 4;

/** Modules dark or light, rows of columns, without the quiet zone. */
export function qrMatrix(value: string): boolean[][] {
  if (!value) throw new Error("qrMatrix: nothing to encode");
  return encode(value, { ecc: "H", border: 0 }).data;
}

/**
 * Side, in modules, of the square cleared for the daisy in an `n`-module code: about 24 % of the side, odd so it
 * centres — at most 8 % of the modules (version 2), about 6 % from version 3 up; far inside what level H restores
 * (30 % of the codewords).
 */
export function qrLogoModules(n: number): number {
  return 2 * Math.round((n * 0.24 - 1) / 2) + 1;
}

/** Scanners need dark on light: the code uses the light scheme's ink on paper-card in both schemes. */
export const QR_COLORS = { dark: tokens.color.light.ink, light: tokens.color.light["paper-card"] } as const;

const LOGO_URI = `data:image/svg+xml;base64,${btoa(QR_LOGO_SVG)}`;

/** Geometry of one code in module units, the quiet zone included. */
export function qrLayout(value: string, { logo = true }: { logo?: boolean } = {}) {
  const matrix = qrMatrix(value);
  const n = matrix.length;
  const k = logo ? qrLogoModules(n) : 0;
  const o = (n - k) / 2;
  const cleared = (x: number, y: number) => logo && x >= o && x < o + k && y >= o && y < o + k;
  /** Runs of dark modules along each row, as [x, y, width]. */
  const runs: [number, number, number][] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!matrix[y]![x] || cleared(x, y) || (x > 0 && matrix[y]![x - 1] && !cleared(x - 1, y))) continue;
      let w = 1;
      while (x + w < n && matrix[y]![x + w] && !cleared(x + w, y)) w++;
      runs.push([x + QR_QUIET_ZONE, y + QR_QUIET_ZONE, w]);
    }
  }
  const side = n + 2 * QR_QUIET_ZONE;
  // The tile sits half a module inside the cleared square.
  const tile = logo ? { at: o + QR_QUIET_ZONE + 0.5, size: k - 1 } : null;
  return { side, runs, tile, n };
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A standalone SVG string of the code (ground, modules, daisy). `title` names it (role="img"). */
export function qrCodeSvg(value: string, { logo = true, title }: { logo?: boolean; title?: string } = {}): string {
  const { side, runs, tile } = qrLayout(value, { logo });
  const d = runs.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join("");
  const a11y = title ? ` role="img" aria-label="${esc(title)}"><title>${esc(title)}</title` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"${a11y}>` +
    `<rect width="${side}" height="${side}" fill="${QR_COLORS.light}"/>` +
    `<path fill="${QR_COLORS.dark}" d="${d}"/>` +
    (tile ? `<image x="${tile.at}" y="${tile.at}" width="${tile.size}" height="${tile.size}" href="${LOGO_URI}"/>` : "") +
    `</svg>`
  );
}

/** The code as a PNG, `size` px square (1024 by default). Browser only. */
export async function qrCodePng(value: string, { size = 1024, logo = true }: { size?: number; logo?: boolean } = {}): Promise<Blob> {
  const { side, runs, tile } = qrLayout(value, { logo });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("qrCodePng: no 2D canvas");
  const u = size / side;
  ctx.fillStyle = QR_COLORS.light;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = QR_COLORS.dark;
  // Whole pixels, so neighbouring modules never leave a hairline between them.
  for (const [x, y, w] of runs) {
    const x0 = Math.round(x * u);
    const y0 = Math.round(y * u);
    ctx.fillRect(x0, y0, Math.round((x + w) * u) - x0, Math.round((y + 1) * u) - y0);
  }
  if (tile) {
    const img = new window.Image();
    img.src = LOGO_URI;
    await img.decode();
    ctx.drawImage(img, tile.at * u, tile.at * u, tile.size * u, tile.size * u);
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("qrCodePng: encoding failed"))), "image/png"),
  );
}

export interface DownloadQrCodeOptions {
  format?: "png" | "svg";
  /** PNG side in px (1024). */
  size?: number;
  logo?: boolean;
  /** Default `ma-qr.png` / `ma-qr.svg`. */
  filename?: string;
}

/** Saves the code as a file through the browser's download. */
export async function downloadQrCode(value: string, { format = "png", size, logo, filename }: DownloadQrCodeOptions = {}) {
  const blob =
    format === "svg"
      ? new Blob([qrCodeSvg(value, { logo })], { type: "image/svg+xml" })
      : await qrCodePng(value, { size, logo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? `ma-qr.${format}`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url));
}
