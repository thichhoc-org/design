import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, MessageCircle } from "lucide-react";

import { Avatar } from "./avatar";
import { CountBadge } from "./count-badge";
import { IconButton } from "./icon-button";

const meta = {
  title: "Display/CountBadge",
  component: CountBadge,
  args: { count: 5, max: 99, tone: "danger", overlap: "rect" },
  argTypes: {
    tone: { control: "inline-radio", options: ["danger", "accent", "neutral"] },
    overlap: { control: "inline-radio", options: ["rect", "circle"] },
  },
  render: (args) => (
    <CountBadge {...args}>
      <IconButton label="Thông báo" variant="secondary" icon={<Bell />} />
    </CountBadge>
  ),
} satisfies Meta<typeof CountBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const OnIconsAndAvatars: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-8">
      <CountBadge count={3} label="3 thông báo mới">
        <IconButton label="Thông báo" variant="secondary" icon={<Bell />} />
      </CountBadge>
      <CountBadge count={128} label="128 tin nhắn chưa đọc">
        <IconButton label="Tin nhắn" variant="secondary" icon={<MessageCircle />} />
      </CountBadge>
      <CountBadge dot overlap="circle" label="Đang trực tuyến" tone="accent">
        <Avatar name="Nguyễn Lan Anh" />
      </CountBadge>
      <CountBadge count={2} overlap="circle" tone="neutral">
        <Avatar name="Trần Minh Đức" size="lg" />
      </CountBadge>
      <span className="inline-flex items-center gap-2 text-body text-ink">
        Bài chưa chấm <CountBadge count={7} tone="accent" />
      </span>
    </div>
  ),
};
