import type { Meta, StoryObj } from "@storybook/react-vite";
import { Copy, Ellipsis, Link, Pencil, Trash2 } from "lucide-react";

import { Button } from "./button";
import { DropdownMenu, type DropdownMenuEntry } from "./dropdown-menu";
import { IconButton } from "./icon-button";

const items: DropdownMenuEntry[] = [
  { label: "Đổi tên", icon: <Pencil />, shortcut: "F2" },
  { label: "Nhân bản", icon: <Copy />, shortcut: "⌘D" },
  { type: "divider" },
  { type: "group", label: "Chia sẻ", items: [{ label: "Sao chép liên kết", icon: <Link /> }] },
  { type: "divider" },
  { label: "Lưu trữ", disabled: true },
  { label: "Xoá lớp", icon: <Trash2 />, danger: true },
];

const meta = {
  title: "Navigation/DropdownMenu",
  component: DropdownMenu,
  args: { items, label: "Thao tác với lớp", openOn: "click", children: <IconButton icon={<Ellipsis />} label="Thêm thao tác" /> },
  argTypes: {
    openOn: { control: "inline-radio", options: ["click", "hover", "context"] },
    side: { control: "inline-radio", options: ["bottom", "top"] },
    align: { control: "inline-radio", options: ["start", "end"] },
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Click: Story = {};

export const Hover: Story = { args: { openOn: "hover", children: <Button variant="secondary">Lớp 9A</Button> } };

export const ContextMenu: Story = {
  args: {
    openOn: "context",
    children: (
      <div className="grid h-40 w-80 place-items-center rounded-lg border border-dashed border-rule-strong text-small text-ink-soft">
        Nhấn chuột phải (hoặc giữ lâu) vào đây
      </div>
    ),
  },
};

export const Checked: Story = {
  args: {
    items: [10, 20, 50].map((n) => ({ label: `${n} / trang`, checked: n === 20 })),
    children: <Button variant="secondary" size="sm">20 / trang</Button>,
  },
};
