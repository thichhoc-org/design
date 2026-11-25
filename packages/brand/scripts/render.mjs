/* ============================================================
   render.mjs — SVG → PNG / ICO with resvg (no system fonts: every
   brand SVG carries its type as outlines, so none are needed, and a
   stray <text> would render as nothing instead of as Times).
   ============================================================ */
import { crc32, deflateSync } from "node:zlib";
import { Resvg } from "@resvg/resvg-js";

function draw(svg, width, background) {
  const r = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    background: background ?? undefined,
    font: { loadSystemFonts: false },
    shapeRendering: 2,
  });
  return r.render();
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Opaque RGB PNG (colour type 2) from RGBA pixels whose alpha is all 255.
 *  Per-row filter chosen by the usual minimum-sum-of-absolutes heuristic. */
function encodeRgb(rgba, width, height) {
  const bpp = 3;
  const stride = width * bpp;
  const raw = Buffer.alloc(height * stride);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    if (rgba[i + 3] !== 255) throw new Error("encodeRgb: pixel is not opaque — flatten first");
    raw[j] = rgba[i];
    raw[j + 1] = rgba[i + 1];
    raw[j + 2] = rgba[i + 2];
  }
  const out = Buffer.alloc(height * (stride + 1));
  const prev = Buffer.alloc(stride);
  const cand = Array.from({ length: 5 }, () => Buffer.alloc(stride));
  for (let y = 0; y < height; y++) {
    const row = raw.subarray(y * stride, (y + 1) * stride);
    const up = y ? raw.subarray((y - 1) * stride, y * stride) : prev;
    let best = 0;
    let bestSum = Infinity;
    for (let f = 0; f < 5; f++) {
      const c = cand[f];
      let sum = 0;
      for (let x = 0; x < stride; x++) {
        const a = x >= bpp ? row[x - bpp] : 0;
        const b = up[x];
        const cc = x >= bpp ? up[x - bpp] : 0;
        let p;
        if (f === 0) p = 0;
        else if (f === 1) p = a;
        else if (f === 2) p = b;
        else if (f === 3) p = (a + b) >> 1;
        else {
          const pa = Math.abs(b - cc);
          const pb = Math.abs(a - cc);
          const pc = Math.abs(a + b - 2 * cc);
          p = pa <= pb && pa <= pc ? a : pb <= pc ? b : cc;
        }
        const v = (row[x] - p) & 0xff;
        c[x] = v;
        sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) {
        bestSum = sum;
        best = f;
      }
    }
    out[y * (stride + 1)] = best;
    cand[best].copy(out, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(out, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function png(svg, width, height, background) {
  const img = draw(svg, width, background);
  if (img.width !== width || img.height !== height) {
    throw new Error(`render: expected ${width}×${height}, resvg drew ${img.width}×${img.height}`);
  }
  return background ? encodeRgb(img.pixels, img.width, img.height) : Buffer.from(img.asPng());
}

/** ICO holding PNG images (every browser and Windows since Vista read it). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4); // planes
    header.writeUInt16LE(32, e + 6); // bits per pixel
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

export async function render(target) {
  if (target.kind === "ico") {
    return ico(target.sizes.map((size, i) => ({ size, data: png(target.svgs[i], size, size) })));
  }
  return png(target.svg, target.width, target.height, target.background);
}
