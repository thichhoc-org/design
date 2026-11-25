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
