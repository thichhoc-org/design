/* ============================================================
   html.js — a checked message → the HTML part of the email.

   Email clients are not browsers. What this file does about it:
   - Layout is tables with role="presentation"; spacing is td
     padding, never margins (Outlook's Word engine drops them).
   - Every style is inline. Gmail on non-Google accounts and many
     corporate clients strip <style>, so the light scheme must stand
     on inline styles alone. <style> only ADDS: the dark scheme, the
     phone padding and Outlook's font fallback.
   - Values are the tokens written out as literal px and hex (no CSS
     variables, no rem: clients cannot resolve them). Nothing here is
     a design value of its own; see the `email` token group.
   - Dark mode follows prefers-color-scheme (Apple Mail, iOS, Outlook
     for Mac) and Outlook.com's data-ogsc/data-ogsb attributes. Gmail
     apps invert colours themselves and cannot be steered.
   ============================================================ */
import { lockupBox } from "@thichhoc-org/brand";
import { tokens } from "@thichhoc-org/tokens";
import { escapeHtml } from "./format.js";

const LIGHT = tokens.color.light;
const DARK = tokens.color.dark;
const TEXT = tokens.text;
const SPACE = tokens.space;
const RADIUS = tokens.radius;
const SIZE = tokens.size;
const EMAIL = tokens.email;
const FONT = tokens.font;

const px = (n) => `${Math.round(n * 100) / 100}px`;
/** n steps of the spacing unit (Tailwind's p-n). */
const u = (n) => px(SPACE.unit * n);
/** A hairline: the same 1 px stroke @thichhoc-org/css draws card borders with. */
const HAIRLINE = "1px";

/** A role's font stack, with single quotes so it fits in style="…". */
const stack = (role) => `'${FONT[role].family}', ${FONT[role].fallback}`.replaceAll('"', "'");

/** A step's line box in whole px. */
const lineBox = (step) => Math.round(TEXT[step].size * TEXT[step].lineHeight);

/** A step of the type scale as inline CSS: face, size, line height (px, so
 *  Outlook does not invent its own), weight, tracking. `lineOf` borrows
 *  another step's line box, so small text beside body text shares its
 *  baseline. */
function type(step, { font = TEXT[step].font, weight = TEXT[step].weight, lineOf = step } = {}) {
  const t = TEXT[step];
  const ls = t.tracking ? `letter-spacing:${t.tracking}em;` : "";
  return `font-family:${stack(font)};font-size:${px(t.size)};line-height:${px(lineBox(lineOf))};font-weight:${weight};${ls}`;
}

const STRONG = TEXT.label.weight;
/** Text with **strong** spans and line breaks → HTML; everything else escaped. */
const rich = (s) =>
  escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, `<strong style="font-weight:${STRONG}">$1</strong>`)
    .replace(/\n/g, "<br>");

/* ---- Colour roles --------------------------------------------------
   Each class names the colour token it paints. Inline styles carry the
   light value; the <style> block repaints the same classes dark. */
const ROLES = {
  "th-page": { bg: "paper" },
  "th-card": { bg: "paper-card", border: "rule" },
  "th-well": { bg: "paper-shade" },
  "th-ink": { fg: "ink" },
  "th-soft": { fg: "ink-soft" },
  "th-faint": { fg: "ink-faint" },
  "th-link": { fg: "accent" },
  "th-btn": { bg: "accent" },
  "th-on-accent": { fg: "on-accent" },
  "th-rule": { border: "rule" },
  "th-rule-strong": { border: "rule-strong" },
  "th-info": { bg: "accent-soft" },
  "th-success": { bg: "success-soft" },
  "th-warning": { bg: "warning-soft" },
  "th-danger": { bg: "danger-soft" },
};

/** Text colour on the surface it sits on, as used below. Every pair must be
 *  in tokens.contrast.pairs, so the token build has checked it in both
 *  schemes (test/email.test.mjs holds this list to that). */
export const PAIRS = [
  ["ink", "paper-card"],
  ["ink-soft", "paper-card"],
  ["ink-faint", "paper-card"],
  ["accent", "paper-card"],
  ["ink-faint", "paper"],
  ["accent", "paper"],
  ["on-accent", "accent"],
  ["ink", "paper-shade"],
  ["ink", "accent-soft"],
  ["ink", "success-soft"],
  ["ink", "warning-soft"],
  ["ink", "danger-soft"],
];

const fg = (role, scheme = LIGHT) => scheme[ROLES[role].fg];
const bg = (role, scheme = LIGHT) => scheme[ROLES[role].bg];
const bd = (role, scheme = LIGHT) => scheme[ROLES[role].border];

/** `class` + inline colour for a text role. */
const ink = (role) => `class="${role}" style="color:${fg(role)};`;

function darkCss() {
  const rules = (scheme, sel = (c) => `.${c}`) =>
    Object.entries(ROLES)
      .map(([c, r]) => {
        const decl = [
          r.fg && `color:${scheme[r.fg]} !important`,
          r.bg && `background-color:${scheme[r.bg]} !important`,
          r.border && `border-color:${scheme[r.border]} !important`,
        ].filter(Boolean);
        return `${sel(c)}{${decl.join(";")}}`;
      })
      .join("\n");
  const logo = ".th-logo-light{display:none !important}.th-logo-dark{display:block !important;max-height:none !important;overflow:visible !important}";
  return [
    ":root{color-scheme:light dark;supported-color-schemes:light dark}",
    "@media (prefers-color-scheme: dark){",
    rules(DARK),
    logo,
    "}",
    // Outlook.com and Outlook apps: they tag the body when they darken it.
    rules(DARK, (c) => `[data-ogsc] .${c}`),
    rules(DARK, (c) => `[data-ogsb] .${c}`),
    `[data-ogsc] ${logo.replaceAll("}.", "} [data-ogsc] .")}`,
    `@media (max-width:${px(EMAIL.width)}){`,
    `.th-outer{padding:${u(4)} ${u(2)} !important}`,
    `.th-pad{padding:${u(6)} ${px(SPACE.gutter)} !important}`,
    "}",
  ].join("\n");
}

/* Google Fonts reaches Apple Mail, iOS Mail and Thunderbird; every other
   client falls back to the stack in the tokens. Weights from the tokens. */
const FONTS_URL =
  "https://fonts.googleapis.com/css2?" +
  ["body", "display", "mono"]
    .map((r) => `family=${FONT[r].family.replaceAll(" ", "+")}:wght@${FONT[r].weights.join(";")}`)
    .join("&") +
  "&display=swap";

const table = (inner, attrs = "") =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${attrs ? ` ${attrs}` : ""}>${inner}</table>`;

/* ---- Blocks ---------------------------------------------------------
   Each returns its HTML and the space it leaves below itself. */
const BLOCKS = {
  heading: (b) => [`<h1 ${ink("th-ink")}margin:0;${type("h3")}">${rich(b.text)}</h1>`, 4],

  paragraph: (b) => [`<p ${ink("th-soft")}margin:0;${type("body")}">${rich(b.text)}</p>`, 4],

  note: (b) => [`<p ${ink("th-faint")}margin:0;${type("small")}">${rich(b.text)}</p>`, 3],

  link: (b) => [
    `<p ${ink("th-faint")}margin:0;${type("small")}">${b.label ? `${rich(b.label)}<br>` : ""}` +
      `<a href="${escapeHtml(b.url)}" target="_blank" ${ink("th-link")}text-decoration:underline;word-break:break-all">${escapeHtml(b.url)}</a></p>`,
    3,
  ],

  button: (b) => {
    // Height = size.control-lg: the label's line box plus equal padding.
    const line = lineBox("label");
    const pad = `${px((SIZE["control-lg"] - line) / 2)} ${px(SPACE["gutter-wide"])}`;
    const r = px(RADIUS.md);
    return [
      table(
        `<tr><td class="th-btn" bgcolor="${bg("th-btn")}" style="border-radius:${r};background-color:${bg("th-btn")};mso-padding-alt:${pad}">` +
          `<a href="${escapeHtml(b.url)}" target="_blank" ${ink("th-on-accent")}display:inline-block;padding:${pad};border-radius:${r};text-decoration:none;${type("label")}mso-padding-alt:0">${rich(b.label)}</a>` +
          `</td></tr>`,
      ),
      6,
    ];
  },

  code: (b) => {
    // Tracking spreads the digits apart; the extra left padding offsets the
    // space letter-spacing leaves after the last one, so the code centres.
    const track = SPACE.unit * 2;
    return [
      table(
        `<tr><td align="center" class="th-well th-ink" bgcolor="${bg("th-well")}" style="background-color:${bg("th-well")};color:${fg("th-ink")};border-radius:${px(RADIUS.md)};` +
          `padding:${u(5)} ${px(SPACE["gutter-wide"])} ${u(5)} ${px(SPACE["gutter-wide"] + track)};${type("h2", { font: "mono" })}letter-spacing:${px(track)}">${escapeHtml(b.code)}</td></tr>` +
          (b.caption ? `<tr><td align="center" style="padding-top:${u(2)}"><p ${ink("th-faint")}margin:0;${type("small")}">${rich(b.caption)}</p></td></tr>` : ""),
        'width="100%"',
      ),
      4,
    ];
  },

  callout: (b) => {
    const c = `th-${b.tone}`;
    return [
      table(
        `<tr><td class="${c}" bgcolor="${bg(c)}" style="background-color:${bg(c)};border-radius:${px(RADIUS.md)};padding:${u(4)}">` +
          `<p ${ink("th-ink")}margin:0;${type("body")}">${rich(b.text)}</p></td></tr>`,
        'width="100%"',
      ),
      4,
    ];
  },

  list: (b) =>
    [
      table(
        b.items
          .map((it, i) => {
            const last = i === b.items.length - 1;
            const mark = b.ordered ? `${i + 1}.` : "•";
            const pad = last ? "0" : `0 0 ${u(2)}`;
            return (
              `<tr><td valign="top" width="${SPACE.unit * 6}" ${ink("th-link")}padding:${pad};${type("body", { weight: STRONG })}">${mark}</td>` +
              `<td valign="top" ${ink("th-soft")}padding:${pad};${type("body")}">${rich(it)}</td></tr>`
            );
          })
          .join(""),
        'width="100%"',
      ),
      4,
    ],

  details: (b) => [
    table(
      b.rows
        .map(([label, value], i) => {
          const line = i < b.rows.length - 1 ? `border-bottom:${HAIRLINE} solid ${bd("th-rule")};` : "";
          return (
            `<tr><td valign="top" class="th-faint th-rule" style="color:${fg("th-faint")};${line}padding:${u(2)} ${u(4)} ${u(2)} 0;${type("small", { lineOf: "body" })}">${rich(label)}</td>` +
            `<td valign="top" align="right" class="th-ink th-rule" style="color:${fg("th-ink")};${line}padding:${u(2)} 0;${type("body")}">${rich(value)}</td></tr>`
          );
        })
        .join(""),
      'width="100%"',
    ),
    4,
  ],

  lines: (b) => {
    const rows = b.items.map((it) => {
      const line = `border-bottom:${HAIRLINE} solid ${bd("th-rule")};`;
      const note = it.note ? `<br><span ${ink("th-faint")}${type("small")}">${rich(it.note)}</span>` : "";
      return (
        `<tr><td valign="top" class="th-ink th-rule" style="color:${fg("th-ink")};${line}padding:${u(3)} ${u(4)} ${u(3)} 0;${type("body")}">${rich(it.label)}${note}</td>` +
        `<td valign="top" align="right" class="th-ink th-rule" style="color:${fg("th-ink")};${line}padding:${u(3)} 0;white-space:nowrap;${type("body")}">${rich(it.value)}</td></tr>`
      );
    });
    if (b.total) {
      const top = `border-top:${HAIRLINE} solid ${bd("th-rule-strong")};`;
      const t = type("title");
      rows.push(
        `<tr><td class="th-ink th-rule-strong" style="color:${fg("th-ink")};${top}padding:${u(3)} ${u(4)} 0 0;${t}">${rich(b.total.label)}</td>` +
          `<td align="right" class="th-ink th-rule-strong" style="color:${fg("th-ink")};${top}padding:${u(3)} 0 0;white-space:nowrap;${t}">${rich(b.total.value)}</td></tr>`,
      );
    }
    return [table(rows.join(""), 'width="100%"'), 6];
  },

  divider: () => [
    table(`<tr><td class="th-rule" style="border-top:${HAIRLINE} solid ${bd("th-rule")};font-size:0;line-height:0;height:0">&nbsp;</td></tr>`, 'width="100%"'),
    6,
  ],
};

/** One row per block; the space between blocks is the padding below each. */
function body(blocks) {
  return blocks
    .map((b, i) => {
      const [html, gap] = BLOCKS[b.type](b);
      // The space ABOVE a divider and a button matches the space below them.
      const before = i > 0 && (b.type === "divider" || b.type === "button") ? 2 : 0;
      const pad = `${u(before)} 0 ${i === blocks.length - 1 ? "0" : u(gap)}`;
      return `<tr><td style="padding:${pad}">${html}</td></tr>`;
    })
    .join("\n");
}

function logo(brand) {
  const box = lockupBox({ domain: true });
  const h = EMAIL["logo-height"];
  const w = Math.round((box.width * h) / box.height);
  const alt = escapeHtml(brand.company.website);
  // Shown in place of the image while a client blocks pictures.
  const altStyle = `${type("title", { font: "display" })}color:${fg("th-link")}`;
  const img = (cls, src, extra = "") =>
    `<img class="${cls}" src="${escapeHtml(src)}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;outline:none;width:${px(w)};height:${px(h)};${altStyle}${extra}">`;
  const dark = brand.logoDarkUrl
    ? `<!--[if !mso]><!-->${img("th-logo-dark", brand.logoDarkUrl, ";display:none;max-height:0;overflow:hidden;mso-hide:all")}<!--<![endif]-->`
    : "";
  return `<a href="${escapeHtml(brand.siteUrl)}" target="_blank" style="text-decoration:none">${img("th-logo-light", brand.logoUrl)}${dark}</a>`;
}

function footer(message, brand) {
  const c = brand.company;
  const p = (inner, last) => `<p ${ink("th-faint")}margin:0 0 ${last ? "0" : u(2)};${type("small")}">${inner}</p>`;
  const a = (href, text) => `<a href="${escapeHtml(href)}" target="_blank" ${ink("th-link")}text-decoration:underline">${escapeHtml(text)}</a>`;
  const links = [a(brand.siteUrl, c.website), a(`mailto:${c.email}`, c.email)];
  if (message.unsubscribeUrl) links.push(a(message.unsubscribeUrl, "Hủy đăng ký nhận thư"));
  return [
    message.reason && p(rich(message.reason)),
    p(`${escapeHtml(c.shortName)} · ${escapeHtml(c.address)}`),
    p(links.join(" · "), true),
  ]
    .filter(Boolean)
    .join("");
}

/** A checked message (see index.js) → a complete HTML document. */
export function renderHtml(message, brand) {
  const width = px(EMAIL.width);
  // Padding after the preheader so clients do not pull body text into the
  // inbox preview line.
  const filler = "\u034f\u200c\u00a0".repeat(90); // combining grapheme joiner, ZWNJ, no-break space
  const page = bg("th-page");
  return `<!doctype html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(message.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>body,table,td,p,a,h1,span{font-family:${FONT.body.fallback.replaceAll('"', "'")} !important}</style><![endif]-->
<!--[if !mso]><!--><link href="${escapeHtml(FONTS_URL)}" rel="stylesheet"><!--<![endif]-->
<style>
${darkCss()}
</style>
</head>
<body class="th-page" style="margin:0;padding:0;width:100%;background-color:${page};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
${message.preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all" aria-hidden="true">${escapeHtml(message.preheader)}${filler}</div>\n` : ""}${table(
    `<tr><td align="center" class="th-outer" style="padding:${u(8)} ${u(4)}">
<!--[if mso]><table role="presentation" align="center" width="${EMAIL.width}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<div style="max-width:${width};margin:0 auto">
${table(`<tr><td style="padding:0 0 ${u(6)}">${logo(brand)}</td></tr>`, 'width="100%"')}
${table(
  `<tr><td class="th-pad" style="padding:${u(8)}">
${table(body(message.blocks), 'width="100%"')}
</td></tr>`,
  `width="100%" class="th-card" bgcolor="${bg("th-card")}" style="background-color:${bg("th-card")};border:${HAIRLINE} solid ${bd("th-card")};border-radius:${px(RADIUS.lg)};border-collapse:separate"`,
)}
${table(`<tr><td style="padding:${u(6)} 0 0">${footer(message, brand)}</td></tr>`, 'width="100%"')}
</div>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`,
    `width="100%" class="th-page" bgcolor="${page}" style="background-color:${page}"`,
  )}
</body>
</html>
`;
}
