import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { tokens } from "@thichhoc-org/tokens";
import { COMPANY } from "@thichhoc-org/brand";
import {
  EmailError,
  PAIRS,
  TEMPLATES,
  composeEmail,
  formatDate,
  formatMinutes,
  formatVnd,
  heading,
  paragraph,
  renderEmail,
} from "../src/index.js";

const OPTIONS = { logoUrl: "https://thichhoc.com/email/lockup-light.png", logoDarkUrl: "https://thichhoc.com/email/lockup-dark.png" };
const EXAMPLES = new URL("../examples/", import.meta.url);
const examples = readdirSync(EXAMPLES)
  .filter((f) => f.endsWith(".json"))
  .map((f) => ({ file: f, ...JSON.parse(readFileSync(new URL(f, EXAMPLES), "utf8")) }));

test("every template has an example, and every example renders", () => {
  const covered = new Set(examples.map((e) => e.template).filter(Boolean));
  for (const name of Object.keys(TEMPLATES)) assert.ok(covered.has(name), `no example for ${name}`);
  for (const ex of examples) {
    const mail = ex.template ? renderEmail(ex.template, ex.data, OPTIONS) : composeEmail(ex.message, OPTIONS);
    assert.ok(mail.subject && mail.html.startsWith("<!doctype html>") && mail.text.length > 0, ex.file);
    // Gmail clips a message over 102 kB and hides the rest behind a link.
    assert.ok(Buffer.byteLength(mail.html) < 60_000, `${ex.file}: ${Buffer.byteLength(mail.html)} bytes`);
  }
});

test("data is escaped in the HTML and kept verbatim in the text", () => {
  const mail = renderEmail("invitation", { inviterName: "<script>x</script>", groupName: 'A "B" & C', url: "https://thichhoc.com/m" }, OPTIONS);
  assert.doesNotMatch(mail.html, /<script>/);
  assert.match(mail.html, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.match(mail.html, /A &quot;B&quot; &amp; C/);
  assert.match(mail.text, /<script>x<\/script> mời bạn tham gia A "B" & C/);
});

test("**strong** becomes <strong> in HTML and plain words in text", () => {
  const mail = composeEmail({ subject: "s", blocks: [paragraph("học **chăm** nhé")] }, OPTIONS);
  assert.match(mail.html, /học <strong style="font-weight:\d+">chăm<\/strong> nhé/);
  assert.match(mail.text, /^học chăm nhé$/m);
});

test("unsafe or relative URLs are refused, naming the field", () => {
  assert.throws(() => renderEmail("reset-password", { url: "javascript:alert(1)" }, OPTIONS), /url: only https, http and mailto/);
  assert.throws(() => renderEmail("reset-password", { url: "/dat-lai" }, OPTIONS), /url: "\/dat-lai" is not an absolute URL/);
  assert.throws(() => renderEmail("welcome", { url: "https://thichhoc.com" }, {}), /options\.logoUrl is required/);
});

test("missing data and unknown names are errors, not blank mails", () => {
  assert.throws(() => renderEmail("login-code", {}, OPTIONS), (e) => e instanceof EmailError && /code is required/.test(e.message));
  assert.throws(() => renderEmail("nope", {}, OPTIONS), /unknown template "nope"/);
  assert.throws(() => renderEmail("toString", {}, OPTIONS), /unknown template/);
  assert.throws(() => renderEmail("security-alert", { event: "x", at: 0, url: "https://a.b" }, OPTIONS), /event must be one of/);
  assert.throws(() => composeEmail({ subject: "s", blocks: [{ type: "video" }] }, OPTIONS), /blocks\[0\]: unknown block type "video"/);
  assert.throws(() => composeEmail({ subject: "s", blocks: [false] }, OPTIONS), /blocks must not be empty/);
});

test("conditional blocks drop out", () => {
  const mail = composeEmail({ subject: "s", blocks: [heading("h"), false, undefined, null, paragraph("p")] }, OPTIONS);
  assert.equal(mail.text.split("\n").filter((l) => l === "H" || l === "p").length, 2);
});

test("unsubscribe: footer link and one-click headers only when given", () => {
  const data = { title: "Tin", paragraphs: ["a"] };
  assert.deepEqual(renderEmail("notice", data, OPTIONS).headers, {});
  const mail = renderEmail("notice", { ...data, unsubscribeUrl: "https://thichhoc.com/huy?u=1" }, OPTIONS);
  assert.equal(mail.headers["List-Unsubscribe"], "<https://thichhoc.com/huy?u=1>");
  assert.equal(mail.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.match(mail.html, /Hủy đăng ký nhận thư/);
});

test("receipt totals the items and adjustments", () => {
  const mail = renderEmail(
    "receipt",
    { orderId: "1", paidAt: "2026-11-27T08:00:00Z", method: "VietQR", items: [{ name: "A", amount: 100000 }], adjustments: [{ name: "Giảm", amount: -20000 }] },
    OPTIONS,
  );
  assert.match(mail.text, /^Tổng cộng: 80\.000 ₫$/m);
  assert.match(mail.text, /^Giảm: −20\.000 ₫$/m);
});

test("formats: đồng, Vietnam time whatever the server zone, durations", () => {
  assert.equal(formatVnd(1290000), "1.290.000 ₫");
  assert.equal(formatDate("2026-11-27T17:30:00Z"), "28/11/2026");
  assert.equal(formatDate("2026-11-27T07:05:00Z", { time: true }), "14:05, 27/11/2026");
  assert.equal(formatMinutes(15), "15 phút");
  assert.equal(formatMinutes(1440), "24 giờ");
  assert.throws(() => formatDate("hôm qua"), /is not a date/);
});

test("the footer carries the registered company facts", () => {
  const mail = renderEmail("welcome", { url: "https://thichhoc.com" }, OPTIONS);
  assert.ok(mail.html.includes(COMPANY.shortName) && mail.text.includes(COMPANY.address));
});

test("every text-on-surface pair the HTML uses is contrast-checked by the token build", () => {
  const checked = new Set(tokens.contrast?.pairs?.map(([f, b]) => `${f}/${b}`) ?? []);
  // dist/tokens.json does not carry the pairs; read the source.
  const src = JSON.parse(readFileSync(new URL("../../tokens/src/tokens.json", import.meta.url), "utf8"));
  for (const [f, b] of src.contrast.pairs) checked.add(`${f}/${b}`);
  for (const [f, b] of PAIRS) assert.ok(checked.has(`${f}/${b}`), `${f} on ${b} is not in tokens.contrast.pairs`);
});

test("source writes no colour, size or duration of its own", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const code = readFileSync(new URL(f, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /#[0-9a-fA-F]{3,8}\b/, `${f}: hex colour`);
    // The only literal px is the 1 px hairline, as in @thichhoc-org/css.
    assert.deepEqual(code.match(/\b\d+(\.\d+)?px\b/g) ?? [], f === "html.js" ? ["1px"] : [], `${f}: px size`);
  }
});

test("the HTML paints both schemes from the tokens", () => {
  const { html } = renderEmail("welcome", { url: "https://thichhoc.com" }, OPTIONS);
  assert.ok(html.includes(`background-color:${tokens.color.light.paper}`));
  assert.ok(html.includes(`background-color:${tokens.color.dark.paper} !important`));
  assert.ok(html.includes(`max-width:${tokens.email.width}px`));
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(html, /class="th-logo-dark"/);
});
