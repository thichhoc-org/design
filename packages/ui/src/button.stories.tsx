import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRight, Download, Trash2 } from "lucide-react";

import { Button } from "./button";

const meta = {
  title: "Actions/Button",
  component: Button,
  args: { children: "Bắt đầu học", variant: "primary", size: "md" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Đăng ký ngay</Button>
      <Button variant="secondary">Xem chi tiết</Button>
      <Button variant="ghost">Để sau</Button>
      <Button variant="danger" leading={<Trash2 />}>
        Xoá lớp
      </Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm">Nhỏ</Button>
      <Button size="md">Vừa</Button>
      <Button size="lg" trailing={<ArrowRight />}>
        Học thử miễn phí
      </Button>
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button leading={<Download />}>Tải tài liệu</Button>
      <Button disabled>Đã hết chỗ</Button>
      <Button loading>Đang thanh toán</Button>
      <Button variant="secondary" loading>
        Đang lưu
      </Button>
      <Button href="https://thichhoc.com" variant="secondary">
        Liên kết dạng nút
      </Button>
    </div>
  ),
};

export const Expand: Story = {
  render: () => (
    <div className="flex max-w-app flex-col gap-3">
      <Button expand size="lg">
        Tiếp tục
      </Button>
      <Button expand variant="ghost">
        Bỏ qua bước này
      </Button>
    </div>
  ),
};
