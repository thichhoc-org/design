import type { Meta, StoryObj } from "@storybook/react-vite";
import { House, MessageCircle, NotebookPen, Plus, Users, Zap } from "lucide-react";

import { AppShell } from "./app-shell";
import { BackToTop, FloatButton, FloatButtonGroup } from "./float-button";

const meta = {
  title: "Navigation/FloatButton",
  component: FloatButton,
  parameters: { layout: "fullscreen" },
  args: { icon: <Plus />, label: "Tạo bài mới", variant: "primary", extended: false },
  argTypes: { variant: { control: "inline-radio", options: ["primary", "secondary"] } },
} satisfies Meta<typeof FloatButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const Long = () => (
  <div className="flex flex-col gap-4">
    {Array.from({ length: 40 }, (_, i) => (
      <p key={i} className="text-body text-ink-soft">
        Đoạn {i + 1}: cuộn xuống để thấy nút lên đầu trang.
      </p>
    ))}
  </div>
);

export const Single: Story = {};

export const Extended: Story = { args: { extended: true } };

export const Group: Story = {
  render: () => (
    <FloatButtonGroup icon={<Zap />} label="Thao tác nhanh">
      <FloatButton icon={<NotebookPen />} label="Ghi chú" variant="secondary" />
      <FloatButton icon={<MessageCircle />} label="Hỏi giáo viên" variant="secondary" />
    </FloatButtonGroup>
  ),
};

/** In an AppShell on a phone the button sits above the bottom nav; BackToTop joins it once the page has scrolled. */
export const InAppShell: Story = {
  render: (args) => (
    <AppShell
      brand={<span className="font-display text-h3 text-ink">thichhoc</span>}
      nav={[
        { label: "Trang chủ", icon: <House />, href: "#", current: true },
        { label: "Lớp học", icon: <Users />, href: "#" },
      ]}
    >
      <Long />
      <FloatButtonGroup>
        <BackToTop />
        <FloatButton {...args} />
      </FloatButtonGroup>
    </AppShell>
  ),
};
