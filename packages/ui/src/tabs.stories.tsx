import type { Meta, StoryObj } from "@storybook/react-vite";

import { Tabs } from "./tabs";

const items = [
  { value: "tong-quan", label: "Tổng quan", content: <p className="text-body text-ink-soft">Khoá học gồm 12 bài, mỗi bài 15 phút.</p> },
  { value: "bai-hoc", label: "Bài học", content: <p className="text-body text-ink-soft">Bài 1: Phân số là gì?</p> },
  { value: "danh-gia", label: "Đánh giá", content: <p className="text-body text-ink-soft">4,8 trên 5 từ 320 học sinh.</p> },
  { value: "chung-chi", label: "Chứng chỉ", disabled: true },
];

const meta = {
  title: "Navigation/Tabs",
  component: Tabs,
  args: { items, label: "Khoá học", variant: "underline" },
  argTypes: { variant: { control: "inline-radio", options: ["underline", "pill"] } },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Underline: Story = {};

export const Pill: Story = { args: { variant: "pill" } };
