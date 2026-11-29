# Email (`@thichhoc-org/email`)

The mail every thichhoc app sends (account, security, payment and
announcements) as pure functions over the tokens and the brand. One call gives
the HTML part, the plain-text part, the subject, the inbox preview line and any
headers to send. No Node API and no DOM, so it runs in a Cloud Function, a
Cloudflare Worker or a Next.js route handler.

```js
import { renderEmail } from "@thichhoc-org/email";

const mail = renderEmail(
  "login-code",
  { name: "Lan", code: "482913", at: new Date(), device: "Chrome trên macOS" },
  {
    logoUrl: "https://thichhoc.com/email/lockup-light.png",
    logoDarkUrl: "https://thichhoc.com/email/lockup-dark.png",
  },
);
// → { subject, preheader, html, text, headers }
await provider.send({ from, to, subject: mail.subject, html: mail.html, text: mail.text, headers: mail.headers });
```

Always send `text` as well as `html` (multipart/alternative). Spam filters
score a mail that has no text part.

Previews of every example, in light and dark: `packages/email/examples/*.html`
(open `index.html`), with the plain text beside each one as `*.txt`.

## Templates

| Name | Sent when | Required data | Optional |
|---|---|---|---|
| `verify-email` | After sign-up, to confirm the address | `email`, `url` | `name`, `code`, `expiresInMinutes` (60) |
| `login-code` | Passwordless sign-in or 2-step code | `code` | `name`, `expiresInMinutes` (10), `at`, `device`, `location`, `ip` |
| `reset-password` | "Quên mật khẩu" | `url` | `name`, `expiresInMinutes` (30), `at`, `device`, `location`, `ip` |
| `welcome` | First sign-in completed | `url` | `name`, `email`, `steps` (3 default steps) |
| `security-alert` | Password changed, email changed, new device | `event`, `at`, `url` (secure the account) | `name`, `device`, `location`, `ip`; `newEmail` (required for `email-changed`, send it to the OLD address) |
| `invitation` | Someone invites an address into a class, group or organisation | `inviterName`, `groupName`, `url` | `name`, `role`, `message`, `expiresAt` |
| `receipt` | Payment succeeded | `orderId`, `paidAt`, `method`, `items[]` (`name`, `amount` in đồng, `detail`) | `adjustments[]` (discounts negative), `total` (default: the sum), `name`, `url` |
| `payment-failed` | Payment declined or abandoned | `planName`, `amount`, `url` (retry) | `name`, `reason`, `orderId` |
| `subscription-expiring` | A few days before a paid plan ends or renews | `planName`, `expiresAt`, `url` | `autoRenew` (switches the copy to "sẽ tự động gia hạn"), `price`, `name` |
| `notice` | Announcements, schedule changes, newsletters | `title`, `paragraphs[]` | `subject`, `preheader`, `name`, `cta {label, url}`, `footnote`, `reason`, `unsubscribeUrl` |

The types (`TemplateData` in `src/index.d.ts`) are the exact contract. Missing
data, a relative or `javascript:` link, or an unknown template throws an
`EmailError` that names the field. A blank mail never goes out.

Dates take a `Date` or an ISO string and always print in Vietnam time
(`14:05, 27/11/2026`), whatever zone the server runs in. Money is in đồng
(`1.290.000 ₫`).

## An app's own mail: blocks

Domain mail (lịch học, điểm số, bài tập, chấm công…) stays in its app, as
components do. The app builds it from the same blocks, and a template moves
here once a second app needs it.

```js
import { composeEmail, heading, paragraph, details, button, note } from "@thichhoc-org/email";

composeEmail(
  {
    subject: "Nhắc lịch: Toán nâng cao lúc 19:30 tối nay",
    preheader: "Buổi 12: Hàm số bậc hai.",
    reason: "Bạn nhận được thư này vì đang học lớp 10A1 trên thichhoc.com.",
    blocks: [
      heading("Tối nay bạn có buổi học"),
      paragraph("Buổi 12 của lớp **10A1** bắt đầu lúc **19:30**."),
      details([["Chủ đề", "Hàm số bậc hai"], ["Giáo viên", "Cô Trần Thu Hà"]]),
      absent && note("Bạn đã báo vắng buổi này."), // false entries are dropped
      button("Vào lớp", url),
    ],
  },
  options,
);
```

| Block | Use |
|---|---|
| `heading(text)` | The one headline at the top of the card |
| `paragraph(text)` | Body text |
| `button(label, url)` | The call to action. One per mail |
| `code(value, caption?)` | A one-time code: large, monospaced, centred |
| `list(items, { ordered })` | Steps (numbered) or points |
| `callout(text, tone)` | `info`, `success`, `warning`, `danger`: a tinted box |
| `details(rows)` | `[label, value]` rows: order facts, the device that signed in |
| `lines(items, total)` | Priced lines with a total. Values are already formatted strings (`formatVnd`) |
| `note(text)` | Small secondary text |
| `link(label, url)` | A URL written out, for when the button does not work |
| `divider()` | A hairline |

Text accepts `**strong**` and `\n`. Everything else is escaped.

## The logo

Mail needs an absolute image URL. Host the two PNGs that `@thichhoc-org/brand`
generates for email (`assets/png/lockup-email-light.png` and
`lockup-email-dark.png`, 3× the 32 px header, about 15 kB each) on a domain you
control. Copy them in the app's build as the stylesheet is copied, and pass the
URLs as `logoUrl` / `logoDarkUrl`. A project without a logo of its own uses its project lockup
("Đề thi | [daisy] thichhoc.com", [brand.md](brand.md)): make the two PNGs with
`thichhoc-brand lockup "<project>" --height 96` and pass those URLs instead. While a client blocks images, the `alt`
text "thichhoc.com" shows in the accent colour in place of the logo.

## How it holds up in mail clients

- **Tables and inline styles.** Gmail on non-Google accounts and many corporate
  gateways strip `<style>`, so the light scheme stands on inline styles alone.
  Spacing is `td` padding, because Outlook's Word engine drops margins.
- **Tokens as literal values.** Mail clients cannot resolve CSS variables or
  `rem`, so colours, type, space and radius are written out from
  `@thichhoc-org/tokens` at render time. The `email` token group holds the two
  values specific to mail: the 600 px content width and the 32 px logo height.
  The source contains no colour or size of its own, and a test enforces it.
- **Dark mode.** `prefers-color-scheme` repaints the same classes from the
  dark scheme (Apple Mail, iOS Mail, Outlook for Mac), and so do Outlook.com's
  `data-ogsc`/`data-ogsb` attributes. The dark lockup replaces the light one.
  The Gmail apps invert colours on their own and cannot be steered. The
  palette's AA pairs survive their inversion well enough.
- **Contrast.** Every text-on-surface pair the HTML uses (`PAIRS`) is in
  `tokens.contrast.pairs`, so the token build checks it in both schemes.
- **Fonts.** Google Fonts loads in Apple Mail, iOS Mail and Thunderbird.
  Everywhere else the token fallback stack applies (Segoe UI in Outlook).
- **Size.** Every example stays well under Gmail's 102 kB clipping limit (the
  test caps it at 60 kB).
- **Outlook desktop.** A fixed 600 px ghost table keeps the width, and the
  button carries `mso-padding-alt`. Rounded corners are square there.

## Copy

Product copy is Vietnamese and speaks to "bạn". A mail says what happened and
what to do within its first two lines, and has one action. Security and account
mail always says what to do if it was not the reader. The footer always says
why the reader got the mail (`reason`) and carries the company facts (from
`COMPANY` in `@thichhoc-org/brand`, shared with documents).

Mail a reader can opt out of (newsletters, promotions, most `notice` mail)
must set `unsubscribeUrl`. That adds the footer link and the
`List-Unsubscribe` / `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
headers that Gmail and Yahoo require from bulk senders. The URL must
unsubscribe on a bare POST, with no page to confirm. Promotional mail also
falls under Nghị định 91/2020/NĐ-CP on spam mail, so check it with whoever owns
compliance before the first campaign. Security and account mail has no
unsubscribe.

## Checks

```bash
pnpm --filter @thichhoc-org/email examples   # re-render examples/*.html|txt after a change
pnpm --filter @thichhoc-org/email check      # fails if a preview is stale (runs in pnpm check)
pnpm --filter @thichhoc-org/email test
```
