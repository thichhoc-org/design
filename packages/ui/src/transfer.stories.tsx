import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Transfer } from "./transfer";

const names = ["Nguyễn Lan Anh", "Lê Văn Bình", "Trần Minh Châu", "Phạm Thu Dung", "Hoàng Gia Huy", "Đặng Khánh Linh", "Vũ Minh Quân", "Bùi Thảo Vy"];
const students = names.map((label, i) => ({ value: `hs${i + 1}`, label, disabled: i === 5 }));

const meta = {
  title: "Inputs/Transfer",
  component: Transfer,
  args: { label: "Học sinh lớp 6A", options: students, titles: ["Chưa xếp lớp", "Lớp 6A"], hint: "Tìm không dấu cũng được" },
  decorators: [(Story) => <div className="max-w-reader">{Story()}</div>],
} satisfies Meta<typeof Transfer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Side by side from `sm`, stacked below. */
export const Playground: Story = {};

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState<string[]>(["hs2", "hs4"]);
    return <Transfer {...args} value={value} onValueChange={setValue} error={value.length > 5 ? "Lớp tối đa 5 em" : undefined} />;
  },
};

const many = Array.from({ length: 2000 }, (_, i) => ({ value: String(i), label: `Học sinh ${String(i + 1).padStart(4, "0")}` }));

/** 2 000 items: each list renders only the rows in view. */
export const LongLists: Story = {
  args: { options: many, titles: undefined, label: "Toàn trường" },
};
