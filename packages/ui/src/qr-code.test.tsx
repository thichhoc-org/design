// @vitest-environment node
/*
 * The QR code still scans with the daisy in it: each shared fixture is drawn exactly as QRCode draws it (qrCodeSvg),
 * rasterised (resvg) and decoded (jsQR). The fixtures are what Flutter's ThQRCode must produce too
 * (flutter/thichhoc_ui/test/fixtures/qr_matrices.json), so this proves both platforms' codes scan.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";

import { qrCodeSvg, qrLayout, qrLogoModules, qrMatrix } from "./qr.js";
import { QR_LOGO_SVG } from "./qr-logo.g.js";

interface Fixture {
  value: string;
  version: number;
  mask: number;
  rows: string[];
}
const fixtures = (
  JSON.parse(
    readFileSync(fileURLToPath(new URL("../../../flutter/thichhoc_ui/test/fixtures/qr_matrices.json", import.meta.url)), "utf8"),
  ) as { codes: Fixture[] }
).codes;

const decode = (svg: string, px: number) => {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: px } }).render();
  return jsQR(new Uint8ClampedArray(png.pixels), png.width, png.height)?.data;
};

describe("QR code", () => {
  it.each(fixtures)("encodes $value as the shared fixture (version $version, mask $mask)", ({ value, rows }) => {
    expect(qrMatrix(value).map((r) => r.map((b) => (b ? "1" : "0")).join(""))).toEqual(rows);
  });

  it.each(fixtures)("$value scans with the daisy in place", ({ value }) => {
    const svg = qrCodeSvg(value);
    expect(svg).toContain("data:image/svg+xml;base64,");
    const side = qrLayout(value).side;
    // Three pixels a module (a small screen code), and a 300 px render.
    expect(decode(svg, side * 3)).toBe(value);
    expect(decode(svg, 300)).toBe(value);
  });

  it("clears at most 8 % of the modules for the daisy, well inside level H's 30 %", () => {
    for (const n of [21, 25, 29, 37, 61, 89, 177]) {
      const k = qrLogoModules(n);
      expect(k % 2).toBe(1);
      expect((k * k) / (n * n)).toBeLessThanOrEqual(0.08);
    }
  });

  it("the daisy is @thichhoc-org/brand's rounded tile, unrecoloured", async () => {
    const { roundedSvg } = await import("@thichhoc-org/brand");
    expect(QR_LOGO_SVG).toBe(roundedSvg(128, { idSuffix: "qr" }));
  });

  it("without the logo every module stays", () => {
    const { runs, tile } = qrLayout("https://thichhoc.com", { logo: false });
    expect(tile).toBeNull();
    const dark = qrMatrix("https://thichhoc.com").flat().filter(Boolean).length;
    expect(runs.reduce((sum, [, , w]) => sum + w, 0)).toBe(dark);
  });
});
