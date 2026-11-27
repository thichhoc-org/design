/* ============================================================
   company.js — the company facts for a document. The facts
   themselves live in @thichhoc-org/brand (src/company.js), shared
   with @thichhoc-org/email; a document can override any field with
   `company:` in its front matter (a branch office, a new address).
   ============================================================ */
import { COMPANY, formatPhone } from "@thichhoc-org/brand";

export { COMPANY, formatPhone };

/** The company facts for one document: the defaults with its overrides. */
export function companyOf(spec) {
  const c = { ...COMPANY, ...(spec.company ?? {}) };
  c.representative = { ...COMPANY.representative, ...(spec.company?.representative ?? {}) };
  return c;
}
