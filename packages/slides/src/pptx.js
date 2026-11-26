/* ============================================================
   pptx.js — the PowerPoint / Google Slides template, from the tokens.

   For people who build decks by hand. One .pptx holds:
     · a slide master per layout (title, agenda, section, content, two
       columns, title only, full-bleed picture, figure + caption, big
       number, quote, question, closing — the dense ones again on ink),
       with placeholders where the HTML layouts put their parts, and the
       logo and slide number where the HTML deck puts them;
     · one example slide per layout;
     · the theme: colour scheme (dk1 ink, lt1 paper, accent1 accent,
       accent2 brand teal, accent3 pollen…) and fonts (Bricolage
       Grotesque headings, Be Vietnam Pro body) — what PowerPoint and
       Google Slides offer in their colour and font pickers.

   Geometry and sizes are the HTML deck's (theme.js): 13.333 × 7.5 in;
   1 in = 144 px at 1920 × 1080, 1 pt = 2 px. The teal backgrounds with
   the daisy motif are PNGs rendered from the HTML layouts themselves
   (templates/backgrounds/, made by `pnpm --filter @thichhoc-org/slides
   examples`), so the template cannot drift from the HTML look.

   The bytes are deterministic: fixed dates in docProps and in the zip.
   ============================================================ */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";
import { tokens } from "@thichhoc-org/tokens";
import { lockupBox, motifSvg } from "@thichhoc-org/brand";
import { PROJECTION, geometry } from "./theme.js";
import { deckCss } from "./html.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const TEMPLATES_DIR = join(HERE, "..", "templates");
/** The teal backgrounds the template uses, by name → file in templates/backgrounds/. */
export const BACKGROUNDS = { teal: "teal-motif.png", quote: "teal-motif-quote.png" };
const resolvePath = (spec) => fileURLToPath(import.meta.resolve(spec));
const LOCKUP = {
  light: resolvePath("@thichhoc-org/brand/assets/png/lockup-light.png"),
  dark: resolvePath("@thichhoc-org/brand/assets/png/lockup-dark.png"),
};
/** The fixed date written into the file, so the same tokens give the same bytes. */
const FIXED_DATE = new Date("2026-01-01T00:00:00Z");

const hex = (c) => c.replace("#", "").toUpperCase();
const L = tokens.color.light;
const D = tokens.color.dark;
const B = tokens.brand;
const F = tokens.font;
const r3 = (n) => Math.round(n * 1000) / 1000;

/* ---------- geometry: px at the raster size → inches, pt ---------- */
const g = geometry();
const PX_PER_IN = g.raster.width / (g.mm.width / 25.4); // 144
const inch = (px) => r3(px / PX_PER_IN);
const W = inch(g.raster.width);
const H = inch(g.raster.height);
/** A token size on the slide, in pt: × projection (px at 1920), px → pt (÷ 2). */
const pt = (token, factor = 1) => Math.round(((tokens.text[token].size * PROJECTION * factor) / 2) * 10) / 10;
const SAFE = (g.mm.safe[0] / g.mm.width) * g.raster.width; // 72 px
const STEP = tokens.space.unit.value * PROJECTION; // 10 px
const X = inch(SAFE + STEP * 4); // text frame, left/right
const Y = inch(SAFE + STEP * 2.4); // text frame, top/bottom
const CW = r3(W - 2 * X);
const GUTTER = inch(STEP * 4);
const TOP = r3(Y + inch(STEP * 13)); // where the body starts under a one-line title

/* ---------- themes (as slides.css maps them) ---------- */
const THEME = {
  paper: { bg: L.paper, fg: L.ink, soft: L["ink-soft"], faint: L["ink-faint"], accent: L.accent, card: L["paper-shade"], logo: "light" },
  ink: { bg: D.paper, fg: D.ink, soft: D["ink-soft"], faint: D["ink-faint"], accent: D.accent, card: D["paper-shade"], logo: "dark" },
  teal: { bg: B.teal, fg: B.petal, soft: L["accent-soft"], faint: L["accent-soft"], accent: B.petal, card: B.shadow, logo: "dark" },
};
const eyebrowColour = (t) => (t === THEME.teal ? t.soft : t.accent);

const png64 = (buf) => `image/png;base64,${Buffer.from(buf).toString("base64")}`;

function lockup(theme, heightPx, y) {
  const box = lockupBox({ domain: true });
  const h = inch(heightPx);
  return { image: { x: X, y, h, w: r3(h * (box.width / box.height)), data: png64(readFileSync(LOCKUP[THEME[theme].logo])) } };
}

const text = (t, size, extra = {}) => ({ fontFace: F.body.family, fontSize: size, color: hex(t.fg), margin: 0, valign: "top", ...extra });
const head = (t, size, extra = {}) => text(t, size, { fontFace: F.display.family, bold: true, ...extra });
const ph = (name, type, box, options, placeholderText) => ({ placeholder: { options: { name, type, ...box, ...options }, text: placeholderText } });

/** Footer: small logo, deck footer text, slide number — as in the HTML deck. */
function chrome(theme) {
  const t = THEME[theme];
  const h = STEP * 4.2;
  const y = r3(H - Y - inch(h));
  const logo = lockup(theme, h, y);
  const x = r3(X + logo.image.w + inch(STEP * 3));
  return {
    objects: [logo, ph("footer", "body", { x, y, w: inch(900), h: inch(h) }, text(t, pt("caption"), { color: hex(t.faint), valign: "middle" }), "Tên bài · lớp")],
    slideNumber: { x: r3(W - X - 1.6), y, w: 1.6, h: inch(h), fontFace: F.mono.family, fontSize: pt("caption"), color: hex(t.soft), align: "right", valign: "middle", margin: 0 },
  };
}
const title = (t, y = Y, h = inch(180)) => ph("title", "title", { x: X, y, w: CW, h }, head(t, pt("h2")), "Tiêu đề trang chiếu");
const body = (t, name, box, size, placeholderText, extra = {}) => ph(name, "body", box, text(t, size, { paraSpaceAfter: 8, ...extra }), placeholderText);
const eyebrow = (t, y, label) =>
  ph("eyebrow", "body", { x: X, y, w: CW, h: inch(48) }, text(t, pt("caption"), { bold: true, color: hex(eyebrowColour(t)), charSpacing: 4 }), label);

/* ---------- the layouts ---------- */

function masters(backgrounds) {
  const bgTeal = { data: png64(backgrounds.teal) };
  const bgQuote = { data: png64(backgrounds.quote) };
  const FOOT = "Lực hấp dẫn · Vật lí 10";
  const list = [];
  const plain = (th) => ({ t: THEME[th], bg: { color: hex(THEME[th].bg) }, c: chrome(th) });

  {
    const t = THEME.teal;
    list.push({
      name: "Trang bìa",
      key: "title",
      background: bgTeal,
      objects: [
        lockup("teal", STEP * 7.2, Y),
        eyebrow(t, inch(340), "LỚP · MÔN · BÀI"),
        ph("title", "title", { x: X, y: inch(400), w: inch(1150), h: inch(320) }, head(t, pt("display")), "Tên bài giảng"),
        body(t, "subtitle", { x: X, y: inch(740), w: inch(1150), h: inch(120) }, pt("lead"), "Bài này trả lời câu hỏi gì", { color: hex(t.soft) }),
        body(t, "byline", { x: X, y: inch(880), w: inch(1150), h: inch(48) }, pt("caption"), "Người trình bày · ngày", { color: hex(t.soft) }),
      ],
      sample: { eyebrow: "VẬT LÍ 10 · BÀI GIẢNG MẪU", title: "Lực hấp dẫn", subtitle: "Vì sao Mặt Trăng không rơi xuống Trái Đất?", byline: "thichhoc.com · Tháng 11/2026" },
    });
  }
  {
    const { t, bg, c } = plain("paper");
    list.push({
      name: "Mục lục",
      key: "agenda",
      background: bg,
      objects: [...c.objects, title(t), body(t, "body", { x: X, y: TOP, w: CW, h: inch(600) }, pt("lead"), "Phần một", { bullet: { type: "number" } })],
      slideNumber: c.slideNumber,
      sample: { title: "Hôm nay", body: "Vật nặng có rơi nhanh hơn không?\nĐịnh luật vạn vật hấp dẫn\nMặt Trăng cũng đang rơi\nThử tài", footer: FOOT },
    });
  }
  {
    const t = THEME.teal;
    const c = chrome("teal");
    list.push({
      name: "Chia phần",
      key: "section",
      background: bgTeal,
      objects: [...c.objects, eyebrow(t, inch(330), "PHẦN 1"), ph("title", "title", { x: X, y: inch(390), w: inch(1250), h: inch(330) }, head(t, pt("display")), "Tên phần")],
      slideNumber: c.slideNumber,
      sample: { eyebrow: "PHẦN 2", title: "Định luật vạn vật hấp dẫn", footer: FOOT },
    });
  }
  for (const th of ["paper", "ink"]) {
    const { t, bg, c } = plain(th);
    const dark = th === "ink" ? " (nền tối)" : "";
    list.push({
      name: `Nội dung${dark}`,
      key: `content-${th}`,
      background: bg,
      objects: [...c.objects, title(t), body(t, "body", { x: X, y: TOP, w: CW, h: inch(600) }, pt("body"), "Mỗi dòng một ý", { bullet: true })],
      slideNumber: c.slideNumber,
      sample: {
        title: "Không khí, chứ không phải khối lượng",
        body: "Hòn đá chạm đất trước chiếc lông vì không khí cản chiếc lông.\nGalileo: các quả cầu nặng nhẹ khác nhau tăng tốc giống hệt nhau.\nNăm 1971, trên Mặt Trăng, chiếc búa và chiếc lông chạm đất cùng lúc.",
        footer: FOOT,
      },
    });
    const colW = r3((CW - GUTTER * 2) / 2);
    list.push({
      name: `Hai cột${dark}`,
      key: `columns-${th}`,
      background: bg,
      objects: [
        ...c.objects,
        title(t),
        body(t, "left", { x: X, y: TOP, w: colW, h: inch(600) }, pt("body"), "Cột trái", { bullet: true }),
        body(t, "right", { x: r3(X + colW + GUTTER * 2), y: TOP, w: colW, h: inch(600) }, pt("body"), "Cột phải", { bullet: true }),
      ],
      slideNumber: c.slideNumber,
      sample: { title: "Quả táo và Mặt Trăng", left: "Cách tâm Trái Đất 1 bán kính\nRơi 4,9 m trong giây đầu tiên", right: "Xa hơn 60 lần: lực yếu đi 3 600 lần\nRơi khoảng 1,4 mm mỗi giây", footer: FOOT },
    });
    list.push({
      name: `Chỉ tiêu đề${dark}: bảng, công thức, mã`,
      key: `title-only-${th}`,
      background: bg,
      objects: [...c.objects, title(t)],
      slideNumber: c.slideNumber,
      sample: { title: "Bạn nặng bao nhiêu trên hành tinh khác?", footer: FOOT },
      table: th,
    });
  }
  {
    const t = THEME.ink;
    list.push({
      name: "Ảnh tràn viền",
      key: "image",
      background: { color: hex(t.bg) },
      objects: [
        ph("picture", "pic", { x: 0, y: 0, w: W, h: H }, {}, ""),
        body(t, "caption", { x: X, y: r3(H - Y - inch(180)), w: inch(860), h: inch(180) }, pt("small"), "Chú thích trên nền đặc, không đặt chữ thẳng lên ảnh", {
          color: hex(t.soft),
          fill: { color: hex(t.bg) },
          margin: 10,
        }),
      ],
      sample: { caption: "Khẩu pháo của Newton: bắn đủ nhanh, viên đạn rơi mãi mà không chạm đất." },
    });
  }
  {
    const { t, bg, c } = plain("paper");
    const figW = r3(((CW - GUTTER * 1.5) * 7) / 12);
    const sideX = r3(X + figW + GUTTER * 1.5);
    list.push({
      name: "Hình + chú thích",
      key: "figure",
      background: bg,
      objects: [
        ...c.objects,
        title(t),
        ph("figure", "pic", { x: X, y: TOP, w: figW, h: inch(560) }, {}, ""),
        body(t, "caption", { x: X, y: r3(TOP + inch(580)), w: figW, h: inch(48) }, pt("caption"), "Hình 1. Chú thích", { color: hex(t.faint) }),
        body(t, "body", { x: sideX, y: TOP, w: r3(X + CW - sideX), h: inch(560) }, pt("small"), "Giải thích hình", { color: hex(t.soft) }),
      ],
      slideNumber: c.slideNumber,
      sample: { title: "Xa gấp đôi, lực chỉ còn một phần tư", caption: "Hình 1. Mỗi vạch trên thước là một khoảng r.", body: "Cách r: lực F.\nCách 2r: lực F/4.\nCách 3r: lực F/9.", footer: FOOT },
    });
  }
  {
    const { t, bg, c } = plain("paper");
    list.push({
      name: "Con số lớn",
      key: "stat",
      background: bg,
      objects: [
        ...c.objects,
        ph("title", "title", { x: X, y: inch(200), w: CW, h: inch(320) }, head(t, pt("display", 1.9), { color: hex(t.accent) }), "42"),
        body(t, "body", { x: X, y: inch(560), w: inch(1500), h: inch(200) }, pt("h2"), "Con số này nói lên điều gì", { fontFace: F.display.family, bold: true }),
        body(t, "source", { x: X, y: inch(790), w: CW, h: inch(60) }, pt("caption"), "Nguồn số liệu", { color: hex(t.faint) }),
      ],
      slideNumber: c.slideNumber,
      sample: { title: "3 tỉ lần", body: "Trái Đất kéo bạn mạnh hơn lực hút giữa hai bạn ngồi cạnh nhau.", source: "Hai người 50 kg cách nhau 1 m hút nhau khoảng 0,000 000 17 N.", footer: FOOT },
    });
  }
  {
    const t = THEME.teal;
    const c = chrome("teal");
    list.push({
      name: "Trích dẫn",
      key: "quote",
      background: bgQuote,
      objects: [
        ...c.objects,
        { text: { text: "“", options: { x: X, y: inch(200), w: 1.5, h: inch(220), ...head(t, pt("display", 2), { color: hex(L.pollen) }) } } },
        ph("title", "title", { x: X, y: inch(400), w: inch(1500), h: inch(240) }, head(t, pt("h2", 1.1)), "Câu trích dẫn"),
        body(t, "attribution", { x: X, y: inch(670), w: inch(1500), h: inch(70) }, pt("lead"), "— Người nói", { color: hex(t.soft) }),
      ],
      slideNumber: c.slideNumber,
      sample: { title: "Mọi vật trong vũ trụ đều hút nhau.", attribution: "— Isaac Newton, Principia (1687)", footer: FOOT },
    });
  }
  {
    const { t, bg, c } = plain("paper");
    const qW = r3(((CW - GUTTER * 1.5) * 7) / 12);
    const aX = r3(X + qW + GUTTER * 1.5);
    const aW = r3(X + CW - aX);
    const y = r3(TOP + inch(60));
    list.push({
      name: "Câu hỏi",
      key: "exercise",
      background: bg,
      objects: [
        ...c.objects,
        eyebrow(t, Y, "CÂU HỎI"),
        title(t, r3(Y + inch(60))),
        body(t, "body", { x: X, y, w: qW, h: inch(540) }, pt("body"), "Câu hỏi và các lựa chọn A, B, C, D"),
        { rect: { x: aX, y, w: aW, h: inch(300), fill: { color: hex(t.card) } } },
        body(t, "answer", { x: r3(aX + 0.15), y: r3(y + 0.15), w: r3(aW - 0.3), h: inch(260) }, pt("body"), "Đáp án: cho hiện khi bấm (Hiệu ứng → Xuất hiện)"),
      ],
      slideNumber: c.slideNumber,
      sample: { eyebrow: "CÂU HỎI", title: "Thử tài", body: "Khoảng cách tăng gấp ba thì lực hút:\nA. giảm 3 lần\nB. giảm 6 lần\nC. giảm 9 lần\nD. không đổi", answer: "C. Lực tỉ lệ nghịch với r²: 3² = 9.", footer: FOOT },
    });
  }
  {
    const t = THEME.teal;
    list.push({
      name: "Kết thúc",
      key: "closing",
      background: bgTeal,
      objects: [
        lockup("teal", STEP * 7.2, Y),
        ph("title", "title", { x: X, y: inch(420), w: inch(1150), h: inch(200) }, head(t, pt("display")), "Cảm ơn"),
        body(t, "body", { x: X, y: inch(650), w: inch(1150), h: inch(220) }, pt("lead"), "Thông tin liên hệ"),
      ],
      sample: { title: "Cảm ơn", body: "contact@thichhoc.com\nthichhoc.com" },
    });
  }
  return list;
}

/** The layout names in the template, in order. */
export const PPTX_LAYOUTS = masters({ teal: Buffer.alloc(0), quote: Buffer.alloc(0) }).map((m) => m.name);

/* ---------- the theme part ---------- */

/** Rewrite ppt/theme/theme1.xml: the colour scheme from the tokens. */
function themeXml(xml) {
  const c = (name, value) => `<a:${name}><a:srgbClr val="${hex(value)}"/></a:${name}>`;
  const scheme =
    `<a:clrScheme name="thichhoc">` +
    c("dk1", L.ink) +
    c("lt1", L.paper) +
    c("dk2", B.shadow) +
    c("lt2", L["paper-shade"]) +
    c("accent1", L.accent) +
    c("accent2", B.teal) +
    c("accent3", L.pollen) +
    c("accent4", L.leaf) +
    c("accent5", L.success) +
    c("accent6", L.danger) +
    c("hlink", L.accent) +
    c("folHlink", L["accent-strong"]) +
    `</a:clrScheme>`;
  if (!/<a:clrScheme [\s\S]*?<\/a:clrScheme>/.test(xml)) throw new Error("pptx: no colour scheme in the theme part");
  return xml.replace(/<a:clrScheme [\s\S]*?<\/a:clrScheme>/, scheme).replace(/(<a:theme [^>]*?)name="[^"]*"/, '$1name="thichhoc"');
}

/** The committed teal backgrounds. */
export function readBackgrounds(dir = join(TEMPLATES_DIR, "backgrounds")) {
  return Object.fromEntries(Object.entries(BACKGROUNDS).map(([k, f]) => [k, readFileSync(join(dir, f))]));
}

/**
 * The template as .pptx bytes. `backgrounds` are the teal PNGs ({ teal,
 * quote }); default: the committed ones in templates/backgrounds/.
 */
export async function buildPptx({ backgrounds = readBackgrounds() } = {}) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "thichhoc.com";
  pptx.company = "thichhoc.com";
  pptx.title = "Mẫu trang chiếu thichhoc";
  pptx.subject = "Slide master và bố cục, sinh từ @thichhoc-org/tokens";
  pptx.theme = { headFontFace: F.display.family, bodyFontFace: F.body.family };

  const list = masters(backgrounds);
  for (const m of list) pptx.defineSlideMaster({ title: m.name, background: m.background, objects: m.objects, ...(m.slideNumber && { slideNumber: m.slideNumber }) });
  for (const m of list) {
    const slide = pptx.addSlide({ masterName: m.name });
    for (const [name, value] of Object.entries(m.sample)) slide.addText(value, { placeholder: name });
    if (m.table) {
      const t = THEME[m.table];
      const cell = (v, strong, fill) => ({
        text: v,
        options: { bold: strong, color: hex(strong ? t.fg : t.soft), fontFace: F.body.family, fontSize: pt("small"), ...(fill && { fill: { color: hex(t.card) } }) },
      });
      const rows = [
        ["Nơi đứng", "Gia tốc rơi (m/s²)", "Cân của bạn 50 kg chỉ"].map((v) => cell(v, true, true)),
        ...[
          ["Mặt Trăng", "1,6", "8 kg"],
          ["Sao Hỏa", "3,7", "19 kg"],
          ["Trái Đất", "9,8", "50 kg"],
          ["Sao Mộc", "24,8", "126 kg"],
        ].map((r) => r.map((v, i) => cell(v, i === 0, false))),
      ];
      slide.addTable(rows, { x: X, y: TOP, w: CW, border: { type: "solid", pt: 1, color: hex(m.table === "ink" ? D.rule : L.rule) }, margin: 0.1 });
    }
    if (m.key === "image") slide.addNotes("Bấm vào khung ảnh để chèn ảnh; ảnh phủ kín trang chiếu. Chữ chỉ đặt trong khung chú thích.");
  }

  // Deterministic bytes: fixed dates, the tokens' colour scheme, files in order.
  const raw = await pptx.write({ outputType: "nodebuffer", compression: true });
  const zip = await JSZip.loadAsync(raw);
  const entries = [];
  for (const name of Object.keys(zip.files)) if (!zip.files[name].dir) entries.push({ name, data: await zip.files[name].async("nodebuffer") });
  // pptxgenjs writes an image once per use and names it after the master:
  // keep one copy of each (the logo is on every master) under a plain ASCII
  // name, and point every relationship at it.
  const canonical = new Map();
  const renamed = new Map();
  const media = entries.filter((e) => e.name.startsWith("ppt/media/")).sort((x, y) => (x.name < y.name ? -1 : 1));
  for (const e of media) {
    const key = createHash("sha256").update(e.data).digest("hex");
    if (!canonical.has(key)) canonical.set(key, { target: `media/image-${canonical.size + 1}${e.name.slice(e.name.lastIndexOf("."))}`, data: e.data });
    renamed.set(e.name.slice("ppt/".length), canonical.get(key).target);
  }
  const files = entries.filter((e) => !e.name.startsWith("ppt/media/"));
  for (const { target, data } of canonical.values()) files.push({ name: `ppt/${target}`, data });
  const iso = FIXED_DATE.toISOString().replace(/\.\d{3}Z$/, "Z");
  const out = new JSZip();
  files.sort((x, y) => (x.name === "[Content_Types].xml" ? -1 : y.name === "[Content_Types].xml" ? 1 : x.name < y.name ? -1 : 1));
  for (let { name, data } of files) {
    if (name === "docProps/core.xml") data = data.toString("utf8").replace(/(<dcterms:(?:created|modified)[^>]*>)[^<]*(<\/dcterms:)/g, `$1${iso}$2`);
    else if (name === "ppt/theme/theme1.xml") data = themeXml(data.toString("utf8"));
    else if (name.endsWith(".rels")) {
      data = data.toString("utf8").replace(/Target="\.\.\/(media\/[^"]+)"/g, (m, t) => (renamed.has(t) ? `Target="../${renamed.get(t)}"` : m));
    }
    out.file(name, data, { date: FIXED_DATE, createFolders: false });
  }
  return out.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 }, platform: "UNIX" });
}

/** The HTML documents the teal backgrounds are rendered from: empty slides with the motif. */
export function backgroundDocuments() {
  const slide = (layout) =>
    `<section class="th-slide layout-${layout} theme-teal"><div class="motif" aria-hidden="true">${motifSvg(1000, { strokeWidth: 3, idSuffix: "bg" })}</div></section>`;
  const doc = (layout) =>
    `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Nền ${layout}</title><style>${deckCss()}</style></head>` +
    `<body class="th-print"><main class="th-deck">${slide(layout)}</main></body></html>`;
  return { teal: doc("title"), quote: doc("quote") };
}
