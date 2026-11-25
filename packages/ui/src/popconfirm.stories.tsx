import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Popconfirm } from "./popconfirm";
import { toast } from "./toast";

const meta = {
  title: "Feedback/Popconfirm",
  component: Popconfirm,
  args: { title: "Xoá thẻ này?", children: <Button variant="ghost">Xoá</Button> },
  decorators: [(Story) => <div className="flex min-h-64 items-center justify-center">{Story()}</div>],
} satisfies Meta<typeof Popconfirm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Danger: Story = {
  args: {
    title: "Xoá thẻ này?",
    body: "Thẻ sẽ vào thùng rác 30 ngày.",
    danger: true,
    confirmLabel: "Xoá",
    onConfirm: () => toast({ message: "Đã xoá thẻ", tone: "success" }),
    children: <Button variant="danger">Xoá thẻ</Button>,
  },
};

export const Async: Story = {
  args: {
    title: "Lưu bản nháp?",
    side: "bottom",
    onConfirm: () => new Promise((r) => setTimeout(r, 1500)),
    children: <Button>Lưu</Button>,
  },
};
