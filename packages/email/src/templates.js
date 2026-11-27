/* ============================================================
   templates.js — the emails every thichhoc app sends: account,
   security, payment and announcements. Each takes the app's data
   and returns a message (subject, preheader, blocks, reason).

   Domain mail (lịch học, điểm số, bài tập…) is not here: an app
   builds it from the same blocks with composeEmail, and it moves
   here when a second app needs it (promote, don't predict).

   Copy rules: speak to "bạn", say what happened and what to do in
   the first two lines, one action per mail, and always tell the
   reader what to do if it was not them.
   ============================================================ */
import { button, callout, code, details, divider, heading, lines, link, list, note, paragraph } from "./blocks.js";
import { EmailError, formatDate, formatMinutes, formatVnd, required } from "./format.js";

const hello = (name) => paragraph(name ? `Chào ${name},` : "Chào bạn,");
const fallback = (url) => link("Nút không bấm được? Mở liên kết này trong trình duyệt:", url);
/** The rows describing where a request came from, without the ones the app does not know. */
const origin = ({ at, device, location, ip }) =>
  [
    at && ["Thời gian", formatDate(at, { time: true, field: "at" })],
    device && ["Thiết bị", device],
    location && ["Vị trí", location],
    ip && ["Địa chỉ IP", ip],
  ].filter(Boolean);

/* ---- Account ------------------------------------------------------ */

function verifyEmail(d) {
  const email = required(d.email, "email");
  const url = required(d.url, "url");
  const valid = formatMinutes(d.expiresInMinutes ?? 60);
  return {
    subject: "Xác nhận địa chỉ email của bạn",
    preheader: `Chỉ còn một bước: xác nhận ${email} cho tài khoản thichhoc.com.`,
    reason: `Bạn nhận được thư này vì địa chỉ ${email} vừa được dùng để đăng ký tài khoản thichhoc.com.`,
    blocks: [
      heading("Xác nhận email của bạn"),
      hello(d.name),
      paragraph(`Chỉ còn một bước nữa: xác nhận **${email}** là email của bạn. Nhờ vậy bạn lấy lại được tài khoản khi quên mật khẩu và nhận đủ thông báo học tập.`),
      button("Xác nhận email", url),
      d.code && paragraph("Hoặc nhập mã này trong ứng dụng:"),
      d.code && code(d.code),
      note(`Liên kết có hiệu lực trong ${valid}. Nếu bạn không đăng ký tài khoản thichhoc.com, hãy bỏ qua thư này.`),
      fallback(url),
    ],
  };
}

function loginCode(d) {
  const value = required(d.code, "code");
  const valid = formatMinutes(d.expiresInMinutes ?? 10);
  const from = origin(d);
  return {
    subject: `Mã đăng nhập thichhoc.com: ${value}`,
    preheader: `Mã có hiệu lực trong ${valid}. Đừng đưa mã này cho bất kỳ ai.`,
    reason: "Bạn nhận được thư này vì có yêu cầu đăng nhập vào tài khoản thichhoc.com gắn với địa chỉ email này.",
    blocks: [
      heading("Mã đăng nhập của bạn"),
      hello(d.name),
      paragraph("Nhập mã dưới đây để đăng nhập vào thichhoc.com:"),
      code(value, `Mã hết hạn sau ${valid} và chỉ dùng được một lần.`),
      from.length > 0 && details(from),
      callout("thichhoc.com không bao giờ hỏi mã này qua điện thoại, tin nhắn hay email. Ai hỏi mã, đó là kẻ gian.", "warning"),
      note("Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua thư này. Không có mã thì không ai vào được tài khoản của bạn."),
    ],
  };
}

function resetPassword(d) {
  const url = required(d.url, "url");
  const valid = formatMinutes(d.expiresInMinutes ?? 30);
  const from = origin(d);
  return {
    subject: "Đặt lại mật khẩu thichhoc.com",
    preheader: `Liên kết đặt lại mật khẩu có hiệu lực trong ${valid}.`,
    reason: "Bạn nhận được thư này vì có yêu cầu đặt lại mật khẩu cho tài khoản thichhoc.com gắn với địa chỉ email này.",
    blocks: [
      heading("Đặt lại mật khẩu"),
      hello(d.name),
      paragraph("Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản thichhoc.com của bạn. Bấm nút dưới đây để chọn mật khẩu mới."),
      button("Đặt mật khẩu mới", url),
      from.length > 0 && details(from),
      note(`Liên kết có hiệu lực trong ${valid} và chỉ dùng được một lần. Nếu bạn không yêu cầu, hãy bỏ qua thư này: mật khẩu hiện tại vẫn giữ nguyên.`),
      fallback(url),
    ],
  };
}

const WELCOME_STEPS = [
  "**Hoàn thiện hồ sơ** để thầy cô và bạn học nhận ra bạn.",
  "**Chọn môn học** bạn quan tâm để nhận gợi ý bài học phù hợp.",
  "**Bật thông báo** để không lỡ lịch học và bài tập mới.",
];

function welcome(d, ctx) {
  const url = required(d.url, "url");
  const who = d.name ?? "bạn";
  const steps = d.steps ?? WELCOME_STEPS;
  return {
    subject: `Chào mừng ${who} đến với thichhoc.com`,
    preheader: `Tài khoản của bạn đã sẵn sàng. ${steps.length} việc nên làm trước buổi học đầu tiên.`,
    reason: d.email ? `Bạn nhận được thư này vì vừa tạo tài khoản thichhoc.com với địa chỉ ${d.email}.` : "Bạn nhận được thư này vì vừa tạo tài khoản thichhoc.com.",
    blocks: [
      heading(`Chào mừng ${who} đến với thichhoc.com`),
      paragraph(`Tài khoản của bạn đã sẵn sàng. Làm trước ${steps.length} việc dưới đây để buổi học đầu tiên suôn sẻ:`),
      list(steps),
      button("Bắt đầu học", url),
      note(`Cần giúp đỡ? Viết cho chúng tôi tại **${ctx.company.email}**, đội ngũ thichhoc.com luôn sẵn lòng.`),
    ],
  };
}

/* ---- Security ----------------------------------------------------- */

const SECURITY = {
  "password-changed": {
    subject: "Mật khẩu thichhoc.com của bạn vừa được thay đổi",
    heading: "Mật khẩu vừa được thay đổi",
    what: () => "Mật khẩu tài khoản thichhoc.com của bạn vừa được thay đổi.",
  },
  "email-changed": {
    subject: "Email đăng nhập thichhoc.com vừa được thay đổi",
    heading: "Email đăng nhập vừa được thay đổi",
    what: (d) => `Email đăng nhập tài khoản thichhoc.com của bạn vừa được đổi sang **${required(d.newEmail, "newEmail")}**. Từ nay thư từ thichhoc.com sẽ gửi đến địa chỉ mới.`,
  },
  "new-login": {
    subject: "Đăng nhập mới vào tài khoản thichhoc.com",
    heading: "Có đăng nhập mới vào tài khoản",
    what: () => "Tài khoản thichhoc.com của bạn vừa được đăng nhập trên một thiết bị mới.",
  },
};
export const SECURITY_EVENTS = Object.keys(SECURITY);

function securityAlert(d) {
  const e = SECURITY[d.event];
  if (!e) throw new EmailError(`event must be one of ${SECURITY_EVENTS.join(", ")}`);
  const url = required(d.url, "url");
  required(d.at, "at");
  return {
    subject: e.subject,
    preheader: "Nếu đó là bạn, bạn không cần làm gì. Nếu không, hãy bảo vệ tài khoản ngay.",
    reason: "Thư bảo mật này được gửi cho mọi tài khoản khi có thay đổi quan trọng. Bạn không thể hủy nhận loại thư này.",
    blocks: [
      heading(e.heading),
      hello(d.name),
      paragraph(e.what(d)),
      details(origin(d)),
      paragraph("Nếu đó là bạn, bạn không cần làm gì thêm."),
      callout("**Không phải bạn?** Hãy bảo vệ tài khoản ngay: đặt lại mật khẩu và đăng xuất khỏi mọi thiết bị.", "danger"),
      button("Bảo vệ tài khoản", url),
    ],
  };
}

/* ---- Invitations -------------------------------------------------- */

function invitation(d) {
  const inviter = required(d.inviterName, "inviterName");
  const group = required(d.groupName, "groupName");
  const url = required(d.url, "url");
  const role = d.role ? ` với vai trò **${d.role}**` : "";
  return {
    subject: `${inviter} mời bạn tham gia ${group}`,
    preheader: `Nhận lời mời để tham gia ${group} trên thichhoc.com.`,
    reason: `Bạn nhận được thư này vì ${inviter} đã mời địa chỉ email này tham gia ${group}.`,
    blocks: [
      heading(`Bạn được mời tham gia ${group}`),
      hello(d.name),
      paragraph(`**${inviter}** mời bạn tham gia **${group}** trên thichhoc.com${role}.`),
      d.message && callout(`“${d.message}”\n— ${inviter}`, "info"),
      button("Nhận lời mời", url),
      note(
        (d.expiresAt ? `Lời mời có hiệu lực đến hết ngày ${formatDate(d.expiresAt, { field: "expiresAt" })}. ` : "") +
          "Nếu bạn không biết người mời, hãy bỏ qua thư này.",
      ),
      fallback(url),
    ],
  };
}

/* ---- Payments ----------------------------------------------------- */

function receipt(d, ctx) {
  const orderId = required(d.orderId, "orderId");
  const items = required(d.items, "items");
  if (!Array.isArray(items) || items.length === 0) throw new EmailError("items must be a non-empty list");
  const adjustments = d.adjustments ?? [];
  const priced = [...items, ...adjustments].map((it, i) => ({
    label: required(it?.name, `items[${i}].name`),
    note: it.detail,
    amount: it.amount,
    value: formatVnd(it.amount, `items[${i}].amount`),
  }));
  const total = d.total ?? priced.reduce((s, it) => s + it.amount, 0);
  return {
    subject: `Biên nhận thanh toán đơn hàng #${orderId}`,
    preheader: `Đã nhận ${formatVnd(total, "total")}. Cảm ơn bạn đã học cùng thichhoc.com.`,
    reason: "Bạn nhận được thư này vì vừa thanh toán trên thichhoc.com.",
    blocks: [
      heading("Thanh toán thành công"),
      hello(d.name),
      paragraph(`Cảm ơn bạn! Chúng tôi đã nhận thanh toán cho đơn hàng **#${orderId}**. Chi tiết ở dưới, bạn nên giữ thư này làm biên nhận.`),
      lines(priced, { label: "Tổng cộng", value: formatVnd(total, "total") }),
      details([
        ["Mã đơn hàng", `#${orderId}`],
        ["Thời gian", formatDate(required(d.paidAt, "paidAt"), { time: true, field: "paidAt" })],
        ["Phương thức", required(d.method, "method")],
      ]),
      d.url && button("Xem đơn hàng", d.url),
      note(`Thư này là biên nhận thanh toán, không phải hóa đơn điện tử. Cần hóa đơn? Viết cho chúng tôi tại **${ctx.company.email}** kèm mã đơn hàng.`),
    ],
  };
}

function paymentFailed(d, ctx) {
  const plan = required(d.planName, "planName");
  const url = required(d.url, "url");
  const amount = formatVnd(required(d.amount, "amount"));
  return {
    subject: `Thanh toán cho ${plan} chưa thành công`,
    preheader: "Hãy thử lại hoặc chọn phương thức khác để hoàn tất.",
    reason: "Bạn nhận được thư này vì vừa thanh toán trên thichhoc.com.",
    blocks: [
      heading("Thanh toán chưa thành công"),
      hello(d.name),
      paragraph(`Giao dịch **${amount}** cho **${plan}** chưa hoàn tất${d.reason ? `: ${d.reason}` : "."}`),
      paragraph("Bạn có thể thử lại hoặc chọn một phương thức thanh toán khác."),
      button("Thanh toán lại", url),
      d.orderId && details([["Mã đơn hàng", `#${d.orderId}`]]),
      note(`Nếu tài khoản của bạn đã bị trừ tiền mà đơn vẫn chưa hoàn tất, hãy viết cho chúng tôi tại **${ctx.company.email}** kèm mã đơn hàng để được kiểm tra.`),
    ],
  };
}

function subscriptionExpiring(d) {
  const plan = required(d.planName, "planName");
  const url = required(d.url, "url");
  const date = formatDate(required(d.expiresAt, "expiresAt"), { field: "expiresAt" });
  const renew = d.autoRenew === true;
  return {
    subject: renew ? `${plan} sẽ tự động gia hạn vào ${date}` : `${plan} của bạn sẽ hết hạn vào ${date}`,
    preheader: renew ? "Bạn không cần làm gì nếu muốn tiếp tục học." : "Gia hạn trước ngày này để việc học không bị gián đoạn.",
    reason: "Bạn nhận được thư này vì đang dùng một gói trả phí trên thichhoc.com.",
    blocks: [
      heading(renew ? "Gói của bạn sắp được gia hạn" : "Gói của bạn sắp hết hạn"),
      hello(d.name),
      paragraph(
        renew
          ? `**${plan}** sẽ tự động gia hạn vào ngày **${date}**. Bạn không cần làm gì nếu muốn tiếp tục học.`
          : `**${plan}** sẽ hết hạn vào ngày **${date}**. Gia hạn trước ngày này để việc học không bị gián đoạn.`,
      ),
      details(
        [
          ["Gói", plan],
          [renew ? "Ngày gia hạn" : "Ngày hết hạn", date],
          d.price !== undefined && [renew ? "Phí gia hạn" : "Giá gia hạn", formatVnd(d.price, "price")],
        ].filter(Boolean),
      ),
      button(renew ? "Quản lý gói" : "Gia hạn ngay", url),
      renew && note("Không muốn gia hạn? Tắt tự động gia hạn trong phần Quản lý gói trước ngày trên."),
    ],
  };
}

/* ---- Announcements ------------------------------------------------ */

function notice(d) {
  const title = required(d.title, "title");
  const paragraphs = required(d.paragraphs, "paragraphs");
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) throw new EmailError("paragraphs must be a non-empty list");
  return {
    subject: d.subject ?? title,
    preheader: d.preheader,
    reason: d.reason ?? "Bạn nhận được thư này vì đã đăng ký nhận tin từ thichhoc.com.",
    unsubscribeUrl: d.unsubscribeUrl,
    blocks: [
      heading(title),
      d.name !== undefined && hello(d.name),
      ...paragraphs.map((p) => paragraph(p)),
      d.cta && button(required(d.cta.label, "cta.label"), required(d.cta.url, "cta.url")),
      d.footnote && divider(),
      d.footnote && note(d.footnote),
    ],
  };
}

/** Every template: its builder and a one-line description (for docs and previews). */
export const TEMPLATES = Object.freeze({
  "verify-email": { build: verifyEmail, description: "Xác nhận địa chỉ email sau khi đăng ký" },
  "login-code": { build: loginCode, description: "Mã đăng nhập một lần (OTP)" },
  "reset-password": { build: resetPassword, description: "Liên kết đặt lại mật khẩu" },
  welcome: { build: welcome, description: "Chào mừng tài khoản mới" },
  "security-alert": { build: securityAlert, description: "Cảnh báo bảo mật: đổi mật khẩu, đổi email, đăng nhập mới" },
  invitation: { build: invitation, description: "Lời mời tham gia lớp, nhóm hoặc tổ chức" },
  receipt: { build: receipt, description: "Biên nhận thanh toán" },
  "payment-failed": { build: paymentFailed, description: "Thanh toán chưa thành công" },
  "subscription-expiring": { build: subscriptionExpiring, description: "Gói trả phí sắp hết hạn hoặc sắp gia hạn" },
  notice: { build: notice, description: "Thông báo chung, bản tin" },
});
