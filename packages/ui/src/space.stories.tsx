import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlignCenter, AlignLeft, AlignRight, Search } from "lucide-react";

import { Button } from "./button";
import { IconButton } from "./icon-button";
import { Space } from "./space";
import { TextField } from "./text-field";

const meta = {
  title: "Layout/Space",
  component: Space,
  args: { children: null, gap: "sm", direction: "horizontal", compact: false },
  argTypes: {
    gap: { control: "inline-radio", options: ["none", "xs", "sm", "md", "lg", "xl"] },
    direction: { control: "inline-radio", options: ["horizontal", "vertical"] },
  },
} satisfies Meta<typeof Space>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Space {...args}>
      <Button variant="secondary">Huỷ</Button>
      <Button variant="secondary">Lưu nháp</Button>
      <Button>Đăng bài</Button>
    </Space>
  ),
};

export const Compact: Story = {
  render: () => (
    <div className="flex max-w-app flex-col gap-6">
      <Space compact label="Chế độ xem">
        <Button variant="secondary">Ngày</Button>
        <Button variant="secondary">Tuần</Button>
        <Button variant="secondary">Tháng</Button>
      </Space>
      <Space compact label="Căn lề">
        <IconButton variant="secondary" icon={<AlignLeft />} label="Căn trái" />
        <IconButton variant="secondary" icon={<AlignCenter />} label="Căn giữa" />
        <IconButton variant="secondary" icon={<AlignRight />} label="Căn phải" />
      </Space>
      <Space compact label="Tìm bài học" className="w-full">
        <TextField label="Tìm bài học" placeholder="Ví dụ: phân số" className="flex-1" />
        <Button leading={<Search />}>Tìm</Button>
      </Space>
      <Space compact direction="vertical" label="Sắp xếp">
        <Button variant="secondary">Mới nhất</Button>
        <Button variant="secondary">Nhiều lượt học</Button>
        <Button variant="secondary">Tên A–Z</Button>
      </Space>
    </div>
  ),
};
