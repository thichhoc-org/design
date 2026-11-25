import type { Meta, StoryObj } from "@storybook/react-vite";

import { Select } from "./select";

const grades = [
  { value: "6", label: "Lớp 6" },
  { value: "7", label: "Lớp 7" },
  { value: "8", label: "Lớp 8" },
  { value: "9", label: "Lớp 9", disabled: true },
];

const meta = {
  title: "Inputs/Select",
  component: Select,
  args: { label: "Khối lớp", options: grades, placeholder: "Chọn khối lớp" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <Select label="Khối lớp" options={grades} placeholder="Chọn khối lớp" hint="Lớp 9 mở vào tháng sau" />
      <Select label="Khối lớp" options={grades} defaultValue="7" />
      <Select label="Khối lớp" options={grades} placeholder="Chọn khối lớp" error="Chọn một khối lớp" />
      <Select label="Khối lớp" options={grades} defaultValue="6" disabled />
    </div>
  ),
};
