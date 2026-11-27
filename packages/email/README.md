# @thichhoc-org/email

thichhoc's emails, built on the design tokens: account, security, payment and
announcement templates, plus blocks for an app's own mail. One call returns the
HTML part (holds up in Gmail, Outlook and Apple Mail, light and dark), the
plain-text part, the subject, the preheader and the headers to send.

```js
import { renderEmail } from "@thichhoc-org/email";

const { subject, html, text, headers } = renderEmail(
  "reset-password",
  { name: "Lan", url: "https://thichhoc.com/dat-lai-mat-khau?token=…" },
  { logoUrl: "https://thichhoc.com/email/lockup-light.png", logoDarkUrl: "https://thichhoc.com/email/lockup-dark.png" },
);
```

Templates: `verify-email`, `login-code`, `reset-password`, `welcome`,
`security-alert`, `invitation`, `receipt`, `payment-failed`,
`subscription-expiring`, `notice`. Previews: `examples/index.html`.

Full guide: [docs/email.md](../../docs/email.md).
