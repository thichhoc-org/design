import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, BookOpen, House, Settings, Users } from "lucide-react";

import { NavMenu, type NavMenuItem } from "./nav-menu";

const items: NavMenuItem[] = [
  { label: "Trang chủ", icon: <House />, href: "#" },
  {
    label: "Lớp học",
    icon: <Users />,
    children: [
      { label: "Lớp 9A", href: "#", current: true },
      { label: "Lớp 9B", href: "#", badge: 3 },
    ],
  },
  { label: "Bài giảng", icon: <BookOpen />, href: "#" },
  { label: "Thông báo", icon: <Bell />, href: "#", dot: true },
  { label: "Cài đặt", icon: <Settings />, href: "#", disabled: true },
];

const meta = {
  title: "Navigation/NavMenu",
  component: NavMenu,
  args: { items, label: "Điều hướng chính", orientation: "vertical", collapsed: false },
  argTypes: { orientation: { control: "inline-radio", options: ["vertical", "horizontal"] } },
  decorators: [(Story) => <div className="max-w-nav">{Story()}</div>],
} satisfies Meta<typeof NavMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};

export const CollapsedRail: Story = { args: { collapsed: true } };

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  decorators: [(Story) => <div className="max-w-page border-b border-rule">{Story()}</div>],
};
