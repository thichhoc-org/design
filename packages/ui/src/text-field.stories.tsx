import type { Meta, StoryObj } from "@storybook/react-vite";
import { Mail, Search } from "lucide-react";

import { TextField } from "./text-field";

const meta = {
  title: "Inputs/TextField",
  component: TextField,
  args: { label: "Họ và tên", placeholder: "Nguyễn Lan Anh" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <TextField label="Email" type="email" placeholder="ten@email.com" hint="Dùng để đăng nhập và nhận biên lai" prefix={<Mail />} />
      <TextField label="Số điện thoại" type="tel" defaultValue="090123456" error="Số điện thoại cần đủ 10 chữ số" />
      <TextField label="Mật khẩu" type="password" defaultValue="matkhau123" />
      <TextField label="Học phí" type="number" defaultValue="990000" suffix="₫" />
      <TextField label="Mã lớp" defaultValue="TOAN-7A" readOnly hint="Không đổi được sau khi tạo lớp" />
      <TextField label="Trường" defaultValue="THCS Lê Lợi" disabled />
      <TextField label="Tìm bài học" placeholder="Phân số, hình học…" prefix={<Search />} />
      <TextField label="Lời nhắn cho giáo viên" multiline rows={4} placeholder="Con em cần ôn thêm phần phân số…" />
    </div>
  ),
};

/** Data entry I (#31): sizes, variants, clear, counter, addons, autosize. */
export const Extended: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <TextField label="Nhỏ" size="sm" placeholder="sm · 36" />
      <TextField label="Vừa" placeholder="md · 44" />
      <TextField label="Lớn" size="lg" placeholder="lg · 52" />
      <TextField label="Nền tô" variant="filled" placeholder="Lọc theo tên" />
      <TextField label="Không viền" variant="borderless" defaultValue="Tiêu đề bài học" />
      <TextField label="Tên hiển thị" defaultValue="Lan Anh" clearable />
      <TextField label="Giới thiệu ngắn" counter maxLength={60} defaultValue="Giáo viên Toán" />
      <TextField label="Trang của lớp" addonBefore="https://" addonAfter=".thichhoc.com" defaultValue="toan-7a" />
      <TextField
        label="Nhận xét"
        multiline
        autosize
        rows={2}
        maxRows={6}
        placeholder="Gõ thêm dòng: ô cao dần tới 6 dòng rồi cuộn"
      />
    </div>
  ),
};
