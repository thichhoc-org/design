// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import {
  daisySvg,
  squareSvg,
  roundedSvg,
  foregroundSvg,
  monochromeSvg,
  lockupSvg,
  lockupBox,
  ogCardSvg,
  motifSvg,
  PETAL_PATH,
  NATIVE_DIAMETER,
  SQUIRCLE_RATIO,
} from "@thichhoc-org/brand";

const strings: string[] = [
  daisySvg(),
  daisySvg(64, { shadow: false, title: "thichhoc" }),
  squareSvg(1024),
  squareSvg(512, { fraction: 0.66 }),
  roundedSvg(32, { idSuffix: "r1" }),
  foregroundSvg(432),
  monochromeSvg(432, { color: "#fff" }),
  lockupSvg(),
  lockupSvg({ theme: "dark", domain: true, height: 40 }),
  ogCardSvg({ width: 600 }),
  motifSvg(800, { strokeWidth: 3, centre: false }),
  PETAL_PATH,
];
const box: { width: number; height: number } = lockupBox({ domain: true });
const numbers: number[] = [NATIVE_DIAMETER, SQUIRCLE_RATIO, box.width];
// @ts-expect-error theme is a closed set
lockupSvg({ theme: "blue" });
void strings;
void numbers;
