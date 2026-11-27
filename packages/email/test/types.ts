// Compiled by `pnpm build` (tsc --noEmit): fails if the public types drift from how callers use them.
import { button, composeEmail, details, heading, paragraph, renderEmail, TEMPLATES, type Email, type EmailOptions } from "@thichhoc-org/email";

const options: EmailOptions = { logoUrl: "https://thichhoc.com/email/lockup-light.png" };
const a: Email = renderEmail("login-code", { code: "482913", device: "Chrome" }, options);
const b: Email = renderEmail("receipt", { orderId: "1", paidAt: new Date(), method: "VietQR", items: [{ name: "Gói", amount: 1 }] }, options);
const c: Email = composeEmail(
  { subject: "Nhắc lịch", blocks: [heading("Tối nay"), paragraph("Chào bạn,"), false, details([["Giờ", "19:30"]]), button("Vào lớp", "https://thichhoc.com")] },
  options,
);
const d: string = TEMPLATES.welcome.description;
const h: Record<string, string> = a.headers;
// @ts-expect-error not a template
renderEmail("newsletter", {}, options);
// @ts-expect-error login-code needs a code
renderEmail("login-code", { device: "Chrome" }, options);
// @ts-expect-error logoUrl is required
composeEmail({ subject: "x", blocks: [] }, {});
void [a, b, c, d, h];
