import type { Meta, StoryObj } from "@storybook/react-vite";

import { Switch } from "./switch";

const meta = {
  title: "Inputs/Switch",
  component: Switch,
  args: { label: "Âm thanh khi trả lời đúng" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col">
      <Switch label="Âm thanh khi trả lời đúng" defaultChecked />
      <Switch label="Nhắc học hằng ngày" description="Gửi thông báo lúc 19:30" />
      <Switch label="Tải bài học để học ngoại tuyến" description="Cần gói Cả năm" disabled />
      <Switch label="Đồng bộ tiến độ" defaultChecked disabled />
    </div>
  ),
};
