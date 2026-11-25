import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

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
  argTypes: { variant: { control: "inline-radio", options: ["underline", "pill", "card"] } },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Underline: Story = {};

export const Pill: Story = { args: { variant: "pill" } };

export const Card: Story = { args: { variant: "card" } };

const many = Array.from({ length: 14 }, (_, i) => ({
  value: `bai-${i + 1}`,
  label: `Bài ${i + 1}`,
  content: <p className="text-body text-ink-soft">Nội dung bài {i + 1}.</p>,
}));

/** More tabs than fit: the list scrolls, with chevrons at the ends for a mouse. */
export const Overflow: Story = { args: { items: many }, decorators: [(Story) => <div className="max-w-md">{Story()}</div>] };

/** Closable and addable tabs, panels kept once visited (try typing, switching away and back). */
export const Editable: Story = {
  render: () => {
    const [tabs, setTabs] = useState([1, 2, 3]);
    const [value, setValue] = useState("1");
    const items = tabs.map((n) => ({
      value: String(n),
      label: `Bản nháp ${n}`,
      closable: tabs.length > 1,
      content: <textarea aria-label={`Bản nháp ${n}`} className="h-24 w-full rounded-md border border-rule-strong bg-paper-card p-2 text-body" />,
    }));
    return (
      <Tabs
        variant="card"
        items={items}
        value={value}
        onValueChange={setValue}
        panelMount="visited"
        onClose={(v) => {
          const rest = tabs.filter((n) => String(n) !== v);
          setTabs(rest);
          if (v === value) setValue(String(rest[0]));
        }}
        onAdd={() => {
          const n = Math.max(0, ...tabs) + 1;
          setTabs([...tabs, n]);
          setValue(String(n));
        }}
      />
    );
  },
};
