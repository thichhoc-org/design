/* ============================================================
   company.js — the operating company, as printed on letterhead,
   letters, quotations, reports and certificates.

   Copied from the thichhoc.com site (web/src/lib/legal.ts in the
   thichhoc-v2 repo), which takes them verbatim from the Giấy chứng
   nhận đăng ký doanh nghiệp. They are public: the site footer and
   the /policy page show them. Keep the Vietnamese strings exactly as
   registered; a document can override any field with `company:` in
   its front matter (a branch office, a new address).
   ============================================================ */

export const COMPANY = Object.freeze({
  /** Full legal name, as on the GCN ĐKDN. */
  name: "CÔNG TY TNHH THICHHOC",
  /** The same name in sentence case, for running text. */
  shortName: "Công ty TNHH THICHHOC",
  /** Abbreviation used in document symbols (số/ký hiệu): 15/THICHHOC-KD. */
  abbreviation: "THICHHOC",
  /** Mã số doanh nghiệp = mã số thuế. */
  taxId: "0402343529",
  address: "Tầng 6, Tòa nhà dầu khí, Số 2 đường 30-4, Phường Hòa Cường, TP Đà Nẵng, Việt Nam",
  /** The place name a letter is dated from (địa danh, Nghị định 30/2020). */
  city: "Đà Nẵng",
  phone: "0862118531",
  email: "contact@thichhoc.com",
  website: "thichhoc.com",
  /** Người đại diện theo pháp luật. */
  representative: Object.freeze({ name: "Nguyễn Anh Thư", title: "Giám đốc" }),
});

/** The company facts for one document: the defaults with its overrides. */
export function companyOf(spec) {
  const c = { ...COMPANY, ...(spec.company ?? {}) };
  c.representative = { ...COMPANY.representative, ...(spec.company?.representative ?? {}) };
  return c;
}

/** "0862118531" → "0862 118 531" (Vietnamese mobile grouping). Other lengths stay as written. */
export function formatPhone(phone) {
  const d = String(phone).replace(/\s+/g, "");
  return /^0\d{9}$/.test(d) ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(phone);
}
