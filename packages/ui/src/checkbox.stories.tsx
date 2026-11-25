import type { Meta, StoryObj } from "@storybook/react-vite";

import { Checkbox } from "./checkbox";

const meta = {
  title: "Inputs/Checkbox",
  component: Checkbox,
  args: { label: "Nhận email nhắc học" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col">
      <Checkbox label="Nhận email nhắc học" description="Mỗi tối lúc 20:00, trừ Chủ nhật" />
      <Checkbox label="Tôi đồng ý với điều khoản dịch vụ" defaultChecked />
      <Checkbox label="Chọn tất cả bài tập" indeterminate defaultChecked />
      <Checkbox label="Đồng bộ với Google Classroom" description="Sắp ra mắt" disabled />
      <Checkbox label="Đã xác minh email" defaultChecked disabled />
    </div>
  ),
};
