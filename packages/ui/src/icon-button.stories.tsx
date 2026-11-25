import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowLeft, Bell, Plus, Search } from "lucide-react";

import { IconButton } from "./icon-button";

const meta = {
  title: "Actions/IconButton",
  component: IconButton,
  args: { icon: <Bell />, label: "Thông báo", variant: "ghost", size: "md" },
  argTypes: {
    variant: { control: "inline-radio", options: ["ghost", "secondary", "primary"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
    icon: { control: false },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <IconButton icon={<ArrowLeft />} label="Quay lại" />
      <IconButton icon={<Search />} label="Tìm kiếm" variant="secondary" />
      <IconButton icon={<Plus />} label="Thêm bài học" variant="primary" />
      <IconButton icon={<Search />} label="Tìm kiếm" variant="secondary" size="sm" />
      <IconButton icon={<Plus />} label="Thêm bài học" variant="primary" size="sm" />
      <IconButton icon={<Bell />} label="Thông báo" disabled />
      <IconButton icon={<Bell />} label="Đang tải thông báo" variant="secondary" loading />
    </div>
  ),
};
