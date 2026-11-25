import type { Meta, StoryObj } from "@storybook/react-vite";

import { CheckboxGroup } from "./checkbox-group";

const subjects = [
  { value: "toan", label: "Toán", description: "Đại số và hình học" },
  { value: "van", label: "Ngữ văn" },
  { value: "anh", label: "Tiếng Anh" },
  { value: "su", label: "Lịch sử", disabled: true },
];

const days = [
  { value: "t2", label: "T2" },
  { value: "t3", label: "T3" },
  { value: "t4", label: "T4" },
  { value: "t5", label: "T5" },
  { value: "t6", label: "T6" },
  { value: "t7", label: "T7" },
  { value: "cn", label: "CN" },
];

const meta = {
  title: "Inputs/CheckboxGroup",
  component: CheckboxGroup,
  args: { label: "Môn học quan tâm", options: subjects, defaultValue: ["toan"] },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof CheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { hint: "Chọn bao nhiêu môn cũng được" } };

export const SelectAll: Story = { args: { selectAll: true } };

export const Horizontal: Story = {
  args: { label: "Ngày học trong tuần", options: days, defaultValue: ["t2", "t4", "t6"], orientation: "horizontal" },
};

export const WithError: Story = { args: { defaultValue: [], error: "Chọn ít nhất một môn" } };

export const Disabled: Story = { args: { disabled: true } };
