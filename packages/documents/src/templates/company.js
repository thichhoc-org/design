/* ============================================================
   company.js — company documents in the brand style: a letter on
   letterhead, a quotation / payment request, a report, a
   certificate. (The administrative letter in the format of Nghị
   định 30/2020 is official-letter.js: that format leaves no room
   for the brand.)
   ============================================================ */
import { renderBody } from "../body.js";
import { companyOf } from "../company.js";
import { amountInWords, block, inline, lines, longDate, money, shortDate, text } from "../text.js";
import { companyBlock, cornerMotif, letterheadBand, lockup, qrBlock, signatureBlock } from "./shared.js";

const SIGNER = "object";

const signerOf = (spec, c) => ({
  onBehalf: spec.signer?.onBehalf,
  title: spec.signer?.title ?? c.representative.title,
  name: spec.signer?.name ?? c.representative.name,
});

const companyFooter = (c) => ({ left: `${c.name} · MST ${c.taxId} · ${c.website}`, right: "Trang {page}/{pages}" });

/* ---------- letter on letterhead ---------- */

export const letterhead = {
  name: "letterhead",
  label: "Thư trên giấy tiêu đề",
  family: "company",
  fields: {
    /** Số: "18/2026/THICHHOC". Optional. */
    number: "string",
    /** YYYY-MM-DD; written "Đà Nẵng, ngày 26 tháng 11 năm 2026". */
    date: "string",
    /** The place before the date. Default the company's city. */
    place: "string",
    /** Recipient: one string, or lines (name, then address). */
    to: "string|array",
    /** What the letter is about: "V/v …". */
    about: "string",
    /** { title, name, onBehalf }. Default the legal representative. */
    signer: SIGNER,
    /** "Trân trọng." before the signature. */
    closing: "string",
    /** Attachments, listed under "Tài liệu gửi kèm". */
    attachments: "array",
  },
  required: [],
  compose(spec, { where }) {
    const c = companyOf(spec);
    const to = spec.to == null ? [] : Array.isArray(spec.to) ? spec.to : [spec.to];
    const dateLine = spec.date ? `${text(spec.place ?? c.city)}, ${longDate(spec.date)}` : "";
    const html =
      `<article class="th-doc th-doc--letter">` +
      letterheadBand(c) +
      (spec.number || dateLine
        ? `<div class="th-letter-ref">${spec.number ? `<p>Số: ${text(spec.number)}</p>` : "<p></p>"}${dateLine ? `<p class="th-letter-date">${dateLine}</p>` : ""}</div>`
        : "") +
      (to.length ? `<div class="th-letter-to"><p><b>Kính gửi:</b> ${text(to[0])}</p>${to.length > 1 ? `<p>${lines(to.slice(1))}</p>` : ""}</div>` : "") +
      (spec.about ? `<p class="th-letter-about"><b>V/v:</b> ${inline(spec.about)}</p>` : "") +
      `<div class="th-prose th-letter-body">${renderBody(spec.body, { where })}</div>` +
      (spec.closing ? `<p class="th-letter-closing">${inline(spec.closing)}</p>` : "") +
      (spec.signer !== undefined || to.length ? `<div class="th-sign-row">${signatureBlock(signerOf(spec, c))}</div>` : "") +
      (spec.attachments?.length
        ? `<div class="th-letter-attach"><p><b>Tài liệu gửi kèm:</b></p><ul>${spec.attachments.map((a) => `<li>${inline(a)}</li>`).join("")}</ul></div>`
        : "") +
      `</article>`;
    return {
      html,
      options: {
        title: spec.title ?? (spec.about ? `Thư — V/v ${spec.about}` : `Thư — ${c.shortName}`),
        header: { left: "thichhoc.com", right: spec.title ?? c.shortName },
        firstPage: { header: null },
        footer: companyFooter(c),
      },
    };
  },
};

/* ---------- quotation / payment request ---------- */

const KINDS = {
  quotation: { title: "Báo giá", numberLabel: "Số" },
  "payment-request": { title: "Đề nghị thanh toán", numberLabel: "Số" },
};

function itemsTable(items, vat, where) {
  let subtotal = 0;
  const rows = items.map((it, i) => {
    const qty = Number(it.quantity ?? 1);
    const price = Number(it.price);
    if (!it.name || !Number.isFinite(price) || !Number.isFinite(qty)) throw new Error(`${where}: item ${i + 1} needs a name, a price and a numeric quantity`);
    const amount = Math.round(qty * price);
    subtotal += amount;
    return (
      `<tr><td class="num">${i + 1}</td>` +
      `<td><span class="th-item-name">${inline(it.name)}</span>${it.description ? `<span class="th-item-desc">${inline(it.description)}</span>` : ""}</td>` +
      `<td>${text(it.unit ?? "")}</td><td class="num">${money(qty)}</td><td class="num">${money(price)}</td><td class="num">${money(amount)}</td></tr>`
    );
  });
  let tax = 0;
  let taxRow = "";
  if (typeof vat === "number") {
    tax = Math.round((subtotal * vat) / 100);
    taxRow = `<tr class="th-sum"><td colspan="5">Thuế GTGT (${money(vat)} %)</td><td class="num">${money(tax)}</td></tr>`;
  } else if (vat === "exempt") {
    taxRow = `<tr class="th-sum"><td colspan="5">Thuế GTGT</td><td class="num">Không chịu thuế</td></tr>`;
  } else if (vat === "included") {
    taxRow = `<tr class="th-sum"><td colspan="6" class="th-sum-note">Đơn giá đã bao gồm thuế GTGT.</td></tr>`;
  }
  const total = subtotal + tax;
  const table =
    `<table class="th-items">` +
    `<thead><tr><th class="num">STT</th><th>Hạng mục</th><th>ĐVT</th><th class="num">Số lượng</th><th class="num">Đơn giá (đ)</th><th class="num">Thành tiền (đ)</th></tr></thead>` +
    `<tbody>${rows.join("")}</tbody>` +
    `<tfoot>` +
    (taxRow && typeof vat === "number" ? `<tr class="th-sum"><td colspan="5">Cộng tiền hàng, dịch vụ</td><td class="num">${money(subtotal)}</td></tr>` : "") +
    taxRow +
    `<tr class="th-total"><td colspan="5">Tổng cộng</td><td class="num">${money(total)}</td></tr>` +
    `</tfoot></table>` +
    `<p class="th-in-words"><b>Bằng chữ:</b> ${text(amountInWords(total))}.</p>`;
  return table;
}

export const quotation = {
  name: "quotation",
  label: "Báo giá / Đề nghị thanh toán",
  family: "company",
  fields: {
    /** "quotation" (default) or "payment-request" — the cover sent with an e-invoice. */
    kind: Object.keys(KINDS),
    number: "string",
    date: "string",
    /** Quotation: valid until (YYYY-MM-DD). */
    validUntil: "string",
    /** { name, address, taxId, contact } */
    customer: "object",
    /** [{ name, description, unit, quantity, price }] — amounts in đồng. */
    items: "array",
    /** VAT: a rate in % (10, 8), "exempt" (không chịu thuế) or "included". Omitted: no VAT line. */
    vat: "number|string",
    /** Payment request: the e-invoice it covers, { number, series, date }. */
    invoice: "object",
    /** Payment request: { bank, account, holder }. */
    payment: "object",
    signer: SIGNER,
  },
  required: ["customer", "items"],
  compose(spec, { where }) {
    const c = companyOf(spec);
    const kind = KINDS[spec.kind ?? "quotation"];
    if (!spec.customer?.name) throw new Error(`${where}: "customer" needs a name`);
    if (!spec.items.length) throw new Error(`${where}: "items" is empty`);
    if (typeof spec.vat === "string" && !["exempt", "included"].includes(spec.vat)) throw new Error(`${where}: "vat" is a rate in %, "exempt" or "included"`);
    if (spec.kind === "payment-request" && !spec.invoice?.number) throw new Error(`${where}: a payment request names the e-invoice it covers: invoice: { number, series, date }`);
    const cu = spec.customer;
    const meta = [
      spec.number && `${kind.numberLabel}: ${text(spec.number)}`,
      spec.date && `Ngày ${shortDate(spec.date)}`,
      spec.validUntil && `Hiệu lực đến ${shortDate(spec.validUntil)}`,
    ].filter(Boolean);
    const party = (label, body) => `<div class="th-party"><p class="th-party-label">${text(label)}</p>${body}</div>`;
    const customer = [
      `<p class="th-co-name">${text(cu.name)}</p>`,
      cu.address && `<p>${text(cu.address)}</p>`,
      cu.taxId && `<p>Mã số thuế: ${text(cu.taxId)}</p>`,
      cu.contact && `<p>Người liên hệ: ${text(cu.contact)}</p>`,
    ]
      .filter(Boolean)
      .join("");
    const inv = spec.invoice;
    const invoiceLine = inv
      ? `<p class="th-invoice-ref">Kèm theo hóa đơn điện tử số <b>${text(inv.number)}</b>${inv.series ? `, ký hiệu <b>${text(inv.series)}</b>` : ""}${inv.date ? `, ngày ${shortDate(inv.date)}` : ""}.</p>`
      : "";
    const pay = spec.payment
      ? `<div class="th-payment"><p class="th-party-label">Thông tin chuyển khoản</p>` +
        [
          spec.payment.holder && `<p>Chủ tài khoản: <b>${text(spec.payment.holder)}</b></p>`,
          spec.payment.account && `<p>Số tài khoản: <b>${text(spec.payment.account)}</b></p>`,
          spec.payment.bank && `<p>Ngân hàng: ${text(spec.payment.bank)}</p>`,
          spec.number && `<p>Nội dung: ${text(spec.number)}</p>`,
        ]
          .filter(Boolean)
          .join("") +
        `</div>`
      : "";
    const html =
      `<article class="th-doc th-doc--quotation">` +
      letterheadBand(c) +
      `<div class="th-qhead"><h1>${text(kind.title)}</h1>${meta.length ? `<p class="th-qhead-meta">${meta.join(" · ")}</p>` : ""}</div>` +
      `<div class="th-parties">${party("Bên cung cấp", companyBlock(c, { contact: false }))}${party("Khách hàng", customer)}</div>` +
      invoiceLine +
      itemsTable(spec.items, spec.vat, where) +
      pay +
      (spec.body ? `<div class="th-prose th-terms">${renderBody(spec.body, { where })}</div>` : "") +
      `<div class="th-sign-row">${signatureBlock({ ...signerOf(spec, c), onBehalf: spec.signer?.onBehalf ?? "Đại diện bên cung cấp" })}</div>` +
      `</article>`;
    return {
      html,
      options: { title: spec.title ?? `${kind.title} ${spec.number ?? ""}`.trim(), footer: companyFooter(c) },
    };
  },
};

/* ---------- report ---------- */

export const report = {
  name: "report",
  label: "Báo cáo",
  family: "company",
  fields: {
    /** The kind above the title. Default "Báo cáo". */
    kind: "string",
    subtitle: "string",
    /** "Quý III/2026". */
    period: "string",
    date: "string",
    /** Who prepared it. Default the company name. */
    author: "string",
    /** Recipient line on the cover. */
    to: "string",
    /** "Lưu hành nội bộ" and the like, on the cover and every running head. */
    distribution: "string",
  },
  required: ["title"],
  compose(spec, { where }) {
    const c = companyOf(spec);
    const facts = [
      ["Đơn vị thực hiện", spec.author ?? c.shortName],
      spec.to && ["Gửi", spec.to],
      spec.period && ["Kỳ báo cáo", spec.period],
      spec.date && ["Ngày", shortDate(spec.date)],
    ].filter(Boolean);
    const cover =
      `<section class="th-cover">` +
      `<div class="th-cover-motif" aria-hidden="true">${cornerMotif("bottom-right")}</div>` +
      `<div class="th-cover-top">${lockup("th-lockup th-lockup--cover")}${spec.distribution ? `<p class="th-cover-dist">${text(spec.distribution)}</p>` : ""}</div>` +
      `<div class="th-cover-title"><p class="th-cover-kind">${text(spec.kind ?? "Báo cáo")}</p><h1>${inline(spec.title)}</h1>` +
      (spec.subtitle ? `<p class="th-cover-sub">${inline(spec.subtitle)}</p>` : "") +
      `</div>` +
      `<dl class="th-cover-facts">${facts.map(([k, v]) => `<div><dt>${text(k)}</dt><dd>${text(v)}</dd></div>`).join("")}</dl>` +
      `</section>`;
    const html = `<article class="th-doc th-doc--report">${cover}<div class="th-prose th-report-body">${renderBody(spec.body, { where })}</div></article>`;
    const head = { left: "thichhoc.com", right: spec.distribution ? `${spec.title} · ${spec.distribution}` : spec.title };
    return {
      html,
      options: { header: head, footer: { right: "Trang {page}/{pages}" } },
    };
  },
};

/* ---------- certificate ---------- */

export const certificate = {
  name: "certificate",
  label: "Giấy chứng nhận",
  family: "certificate",
  fields: {
    /** Default "Giấy chứng nhận". */
    heading: "string",
    /** Who it is for. */
    recipient: "string",
    /** Line under the name: date of birth, school, class. */
    recipientNote: "string",
    /** Số: printed bottom-left, also in the verification URL's caption. */
    number: "string",
    date: "string",
    place: "string",
    /** Verification page: printed as a QR code. */
    url: "string",
    /** One or two signers: [{ title, name, onBehalf }]. Default the legal representative. */
    signers: "array",
  },
  required: ["recipient"],
  compose(spec, { where }) {
    const c = companyOf(spec);
    const rep = { title: c.representative.title, name: c.representative.name };
    // The first signer is the legal representative unless named otherwise.
    const signers = spec.signers?.length ? spec.signers.map((s, i) => (i === 0 && !s.name ? { ...rep, ...s, name: rep.name } : s)) : [rep];
    if (signers.length > 2) throw new Error(`${where}: a certificate has one or two signers`);
    const dateLine = spec.date ? `<p class="th-cert-date">${text(spec.place ?? c.city)}, ${longDate(spec.date)}</p>` : "";
    const html =
      `<article class="th-doc th-doc--certificate">` +
      `<div class="th-cert-frame">` +
      `<div class="th-cert-motif th-cert-motif--a" aria-hidden="true">${cornerMotif("top-left")}</div>` +
      `<div class="th-cert-motif th-cert-motif--b" aria-hidden="true">${cornerMotif("bottom-right")}</div>` +
      `<header class="th-cert-head">${lockup("th-lockup th-lockup--cert")}<p class="th-cert-issuer">${text(c.name)}</p></header>` +
      `<div class="th-cert-main">` +
      `<h1 class="th-cert-heading">${text(spec.heading ?? "Giấy chứng nhận")}</h1>` +
      `<p class="th-cert-lead">Chứng nhận</p>` +
      `<p class="th-cert-name">${text(spec.recipient)}</p>` +
      (spec.recipientNote ? `<p class="th-cert-note">${inline(spec.recipientNote)}</p>` : "") +
      `<div class="th-cert-body">${block(spec.body)}</div>` +
      `</div>` +
      `<footer class="th-cert-foot">` +
      `<div class="th-cert-ref">${spec.url ? qrBlock(spec.url, "Xác minh giấy chứng nhận", "th-qr th-qr--cert") : ""}${spec.number ? `<p class="th-cert-number">Số: ${text(spec.number)}</p>` : ""}</div>` +
      `<div class="th-cert-signs">${dateLine}<div class="th-cert-signers">${signers.map((s) => signatureBlock(s)).join("")}</div></div>` +
      `</footer>` +
      `</div>` +
      `</article>`;
    return {
      html,
      options: { title: spec.title ?? `${spec.heading ?? "Giấy chứng nhận"} — ${spec.recipient}`, header: null, footer: null },
    };
  },
};
