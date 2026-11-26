import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, BookOpen, House, Users } from "lucide-react";

import { BottomNav } from "./bottom-nav";

const meta = {
  title: "Navigation/BottomNav",
  component: BottomNav,
  args: {
    fixed: false,
    items: [
      { label: "Trang chủ", icon: <House />, href: "#", current: true },
      { label: "Lớp học", icon: <Users />, href: "#", badge: 3 },
      { label: "Bài giảng", icon: <BookOpen />, href: "#" },
      { label: "Thông báo", icon: <Bell />, href: "#", dot: true },
    ],
  },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof BottomNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LargeCount: Story = {
  args: {
    items: [
      { label: "Trang chủ", icon: <House />, href: "#" },
      { label: "Thông báo", icon: <Bell />, href: "#", badge: 128, current: true },
      { label: "Lớp học", icon: <Users />, href: "#" },
    ],
  },
};
