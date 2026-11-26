import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { Button } from "./button";
import { Card } from "./card";
import { Cluster, Stack } from "./stack";

const meta = {
  title: "Layout/Stack · Cluster",
  component: Stack,
  args: { gap: "md", align: "stretch" },
  argTypes: {
    gap: { control: "inline-radio", options: ["none", "xs", "sm", "md", "lg", "xl"] },
    align: { control: "inline-radio", options: ["start", "center", "end", "stretch"] },
  },
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StackPlayground: Story = {
  render: (args) => (
    <Stack {...args} className="max-w-app">
      <Card>Bài 1 · Số tự nhiên</Card>
      <Card>Bài 2 · Phép cộng và phép trừ</Card>
      <Button>Học tiếp</Button>
    </Stack>
  ),
};

export const Gaps: Story = {
  render: () => (
    <Stack gap="lg">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((gap) => (
        <Cluster key={gap} gap={gap}>
          <Badge>{gap}</Badge>
          <Badge tone="accent">Toán</Badge>
          <Badge tone="success">Đã nộp</Badge>
          <Badge tone="warning">Sắp hết hạn</Badge>
        </Cluster>
      ))}
    </Stack>
  ),
};

export const ClusterBetween: Story = {
  render: () => (
    <Stack gap="lg" className="max-w-page">
      <Cluster justify="between">
        <h2 className="font-display text-h3 text-ink">Lớp 9A</h2>
        <Cluster gap="sm">
          <Button variant="secondary" size="sm">
            Xuất điểm
          </Button>
          <Button size="sm">Thêm học sinh</Button>
        </Cluster>
      </Cluster>
      <Cluster gap="xs">
        {["Đại số", "Hình học", "Xác suất", "Thống kê", "Hàm số", "Phương trình", "Bất đẳng thức"].map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </Cluster>
    </Stack>
  ),
};
