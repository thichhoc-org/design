/* ============================================================
   render.js — HTML document → PNG at the canvas's exact size, with
   Playwright's Chromium.

   The page is served from a private origin through request
   interception: the document from memory, the fonts from
   @thichhoc-org/brand/fonts (and KaTeX's, for math), and every other request aborted — a
   template can never pull something off the network, so two machines
   draw the same thing.

   Before the screenshot the page is CHECKED, not just drawn:
     · every font face that was requested loaded;
     · every text is WCAG large text (the theme contrast relies on it);
     · the text was shrunk (--fit, down to 0.6) until it fits its box,
       and still fits;
     · every element marked data-safe (logo, text, counter) lies
       inside the platform safe zone from tokens.format.
   A failed check throws; nothing is written.
   ============================================================ */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tokens } from "@thichhoc-org/tokens";
import { FONTS_DIR, KATEX_DIR, buildHtml } from "./html.js";

const ORIGIN = "https://social.thichhoc.local";
const FIT_MIN = 0.6;

/* Runs inside the page. Returns { fit, problems }. */
function inspect(fitMin) {
  const problems = [];
  const canvas = document.querySelector(".canvas");
  const content = document.querySelector("[data-fit]");
  const overflows = () =>
    !!content && (content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1);
  let fit = 1;
  while (overflows() && fit > fitMin + 1e-9) {
    fit = Math.round((fit - 0.02) * 100) / 100;
    canvas.style.setProperty("--fit", String(fit));
  }
  if (overflows()) problems.push(`the text does not fit even at ${Math.round(fitMin * 100)}% — shorten it`);

  for (const f of document.fonts) {
    if (f.status === "error") problems.push(`font ${f.family} ${f.weight} failed to load`);
  }
  const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
  for (const el of document.querySelectorAll("[data-safe]")) {
    const fam = getComputedStyle(el).fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
    if (el.textContent.trim() && !loaded.includes(fam)) problems.push(`"${el.textContent.trim().slice(0, 30)}" is not set in a loaded brand face (${fam})`);
  }

  /* Every word on a canvas must be WCAG "large text" (≥ 24 px, or ≥ 18.66 px
     at 600+): the theme colours are contrast-checked against 3:1 on that
     promise (test/social.test.mjs). */
  for (const el of document.querySelectorAll("[data-safe]")) {
    if (!el.textContent.trim()) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10);
    if (!(size >= 24 || (size >= 18.66 && weight >= 600))) {
      problems.push(`"${el.textContent.trim().slice(0, 30)}" is ${size.toFixed(1)} px / ${weight} — below large-text size`);
    }
  }

  const [t, r, b, l] = canvas.dataset.safeBox.split(" ").map(Number);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const box = { left: l, top: t, right: W - r, bottom: H - b };
  const rectsOf = (el) => {
    if (el.querySelector("svg") || !el.textContent.trim()) return [el.getBoundingClientRect()];
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter((x) => x.width > 0 && x.height > 0);
  };
  for (const el of document.querySelectorAll("[data-safe]")) {
    for (const rc of rectsOf(el)) {
      const out =
        rc.left < box.left - 0.5 || rc.top < box.top - 0.5 || rc.right > box.right + 0.5 || rc.bottom > box.bottom + 0.5;
      if (out) {
        const what = el.textContent.trim().slice(0, 40) || el.className;
        problems.push(
          `"${what}" leaves the safe zone: [${Math.round(rc.left)}, ${Math.round(rc.top)}, ${Math.round(rc.right)}, ${Math.round(rc.bottom)}] vs [${box.left}, ${box.top}, ${box.right}, ${box.bottom}]`,
        );
        break;
      }
    }
  }
  // The avatar is cropped to a circle: its content must also sit inside it.
  if (canvas.dataset.format === "avatar") {
    const cx = W / 2;
    const cy = H / 2;
    const R = Math.min(W, H) / 2;
    for (const el of document.querySelectorAll("[data-safe]")) {
      for (const rc of rectsOf(el)) {
        const corners = el.querySelector("svg")
          ? [] // the daisy is round; its box corners are empty
          : [
              [rc.left, rc.top],
              [rc.right, rc.top],
              [rc.left, rc.bottom],
              [rc.right, rc.bottom],
            ];
        if (corners.some(([x, y]) => Math.hypot(x - cx, y - cy) > R)) {
          problems.push(`"${el.textContent.trim().slice(0, 40)}" is cut off by the circular crop`);
          break;
        }
      }
    }
  }
  return { fit, problems };
}

/** Open a browser for a batch of renders. Call close() when done. */
export async function openRenderer() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    throw new Error("playwright is not installed — run `pnpm install` in the design repo");
  }
  let browser;
  try {
    // THICHHOC_CHROMIUM: a Chromium/Chrome already on the machine (a container
    // with /usr/bin/chromium, CI with Chrome) instead of Playwright's download.
    const executablePath = process.env.THICHHOC_CHROMIUM || undefined;
    browser = await chromium.launch({ executablePath, args: ["--font-render-hinting=none", "--disable-lcd-text"] });
  } catch (e) {
    if (/Executable doesn't exist|install/i.test(String(e.message))) {
      throw new Error("Chromium for Playwright is missing — run `pnpm --filter @thichhoc-org/social exec playwright install chromium`");
    }
    throw e;
  }

  /** Render one validated slide. Returns { png, fit }. */
  async function render(spec, { safeOverlay = false } = {}) {
    const f = tokens.format[spec.format];
    const html = buildHtml(spec, { fontBase: `${ORIGIN}/fonts/`, safeOverlay });
    const context = await browser.newContext({
      viewport: { width: f.width, height: f.height },
      deviceScaleFactor: 1,
      locale: "vi-VN",
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN) return route.abort();
        if (url.pathname === "/") return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html });
        const m = url.pathname.match(/^\/fonts\/([\w.-]+\.ttf)$/);
        if (m) return route.fulfill({ status: 200, contentType: "font/ttf", body: readFileSync(join(FONTS_DIR, m[1])) });
        const k = url.pathname.match(/^\/katex\/(KaTeX_[\w-]+\.(woff2|woff|ttf))$/);
        if (k) return route.fulfill({ status: 200, contentType: `font/${k[2]}`, body: readFileSync(join(KATEX_DIR, "fonts", k[1])) });
        return route.abort();
      });
      await page.goto(`${ORIGIN}/`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const { fit, problems } = await page.evaluate(inspect, FIT_MIN);
      if (problems.length) {
        const err = new Error(problems.join("\n"));
        err.problems = problems;
        throw err;
      }
      const png = await page.screenshot({
        type: "png",
        clip: { x: 0, y: 0, width: f.width, height: f.height },
        animations: "disabled",
        caret: "hide",
      });
      return { png, fit };
    } finally {
      await context.close();
    }
  }

  return { render, close: () => browser.close() };
}
