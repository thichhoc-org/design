import type { Meta, StoryObj } from "@storybook/react-vite";

import { Progress } from "./progress";

const meta = {
  title: "Feedback/Progress",
  component: Progress,
  args: { value: 45, label: "Tiến độ khoá học" },
  argTypes: {
    type: { control: "inline-radio", options: ["line", "circle", "dashboard"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    status: { control: "inline-radio", options: ["normal", "success", "warning", "danger"] },
  },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Lines: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Progress value={30} size="sm" label="Tải tệp lên" />
      <Progress value={45} label="Tiến độ khoá học" />
      <Progress value={100} status="success" label="Đã xong" />
      <Progress value={70} status="warning" label="Dung lượng" />
      <Progress value={52} status="danger" label="Tải lên lỗi" />
      <Progress value={3} max={5} steps={5} valueText="3/5 bài" label="Bài đã làm" />
      <Progress label="Đang chuẩn bị" />
    </div>
  ),
};

export const Circles: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      <Progress type="circle" value={75} size="sm" label="Nhỏ" />
      <Progress type="circle" value={75} label="Vừa" />
      <Progress type="circle" value={100} size="lg" status="success" label="Xong" />
      <Progress type="dashboard" value={62} size="lg" label="Điểm trung bình" valueText="6,2" />
      <Progress type="circle" label="Đang tải" />
    </div>
  ),
};
