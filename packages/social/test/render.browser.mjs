/* Renders every format × layout in Chromium and asserts what the renderer
   checks before every screenshot: exact pixel size, fonts loaded, text that
   fits, and logo + text inside tokens.format.*.safe (and the avatar circle).
   Needs Playwright's Chromium, so it is NOT part of `pnpm test` / CI:

     pnpm --filter @thichhoc-org/social test:render                         */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { tokens } from "@thichhoc-org/tokens";
import { FORMATS, LAYOUTS, openRenderer, validateSpec } from "../src/index.js";

/* Copy on the long side of what each layout is meant for, in Vietnamese with
   stacked diacritics, so the fit and the safe-zone checks have work to do. */
const COPY = {
  tip: { eyebrow: "Mẹo học", title: "Tự kiểm tra *nhớ lâu hơn* đọc lại nhiều lần", body: "Gấp sách lại và thử nhớ xem mình vừa học gì. Mỗi lần cố nhớ ra là một lần trí nhớ được củng cố." },
  quote: { body: "Học thầy không tày *học bạn*, ăn cây nào rào cây ấy.", attribution: "Tục ngữ Việt Nam" },
  title: { eyebrow: "Vật lý", title: "Vì sao Mặt Trăng *không rơi* xuống đất?" },
  list: { eyebrow: "Thói quen", title: "Một buổi ôn bài 25 phút", items: ["5 phút nhớ lại bài cũ, không mở sách", "15 phút làm bài tập mới", "5 phút ghi ra ba điều vừa học"] },
  announcement: { eyebrow: "Bài viết mới", title: "Lực hấp dẫn: vì sao Mặt Trăng không rơi?", body: "Những thí nghiệm bạn tự chạy ngay trên trang.", cta: "thichhoc.com/blog" },
  collection: { eyebrow: "Đề chính thức · HSG cấp tỉnh · Lớp 9", title: "Đề thi học sinh giỏi *Ngữ văn* 9 tỉnh Nghệ An năm học 2024–2025", items: ["Có đáp án", "Hướng dẫn chấm", "Word, PDF"], badge: "1250 đề", sheet: "Ngữ văn" },
  mark: { title: "Học tập để vươn mình cùng dân tộc" },
  spotlight: { eyebrow: "Đề thi Tin học trẻ", title: "Đề thi Tin học trẻ toàn quốc năm 2019 – Bảng B1 (THCS), lập trình Pascal/C/C++ và *Scratch*", cta: "dethi.thichhoc.com" },
  lesson: { eyebrow: "Câu đố cờ mỗi ngày", title: "Trắng chiếu hết trong 3 nước", board: "6k1/1b1qbppp/3p4/3Pp2Q/4P3/4P3/1r1N2PP/5RK1 w - - 1 1", highlight: ["b4", "b2"] },
};

let r;
before(async () => (r = await openRenderer()));
after(() => r?.close());

for (const format of FORMATS) {
  for (const layout of LAYOUTS) {
    if ((layout === "collection" || layout === "spotlight") && format !== "og") continue;
    // A lesson slide (formula, code, board) is carousel/story/reel artwork: no room for it on a cover, thumbnail or avatar.
    if (layout === "lesson" && !["post-square", "post-portrait", "story", "reel"].includes(format)) continue;
    // A one-line tagline is the most the avatar circle holds under the daisy.
    const copy = format === "avatar" && layout === "mark" ? { title: "Toán" } : COPY[layout];
    test(`${format} × ${layout}`, async () => {
      const { png } = await r.render(validateSpec({ format, layout, ...copy }));
      const f = tokens.format[format];
      assert.equal(png.readUInt32BE(16), f.width);
      assert.equal(png.readUInt32BE(20), f.height);
    });
  }
}

test("text that cannot fit is refused, not cropped", async () => {
  const title = "Một tiêu đề rất dài ".repeat(120);
  await assert.rejects(r.render(validateSpec({ format: "og", layout: "tip", title })), /does not fit/);
});
