import type { Meta, StoryObj } from "@storybook/react-vite";

import { CodeInput } from "./code-input";

const meta = {
  title: "Inputs/CodeInput",
  component: CodeInput,
  args: { label: "Mã xác nhận", hint: "Mã gồm 6 chữ số, gửi qua tin nhắn" },
} satisfies Meta<typeof CodeInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <CodeInput label="Mã điểm danh" defaultValue="739" />
      <CodeInput label="Mã xác nhận" defaultValue="739204" error="Mã không đúng hoặc đã hết hạn" />
      <CodeInput label="Mã PIN" length={4} defaultValue="12" disabled />
    </div>
  ),
};
