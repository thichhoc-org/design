import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "./card";
import { Countdown, Statistic } from "./statistic";

const meta = {
  title: "Display/Statistic",
  component: Statistic,
  args: { label: "Học sinh đang học", value: 1248, suffix: "người", delta: 12.5, deltaSuffix: "%", deltaLabel: "so với tháng trước", size: "md", positive: "up" },
  argTypes: {
    size: { control: "inline-radio", options: ["md", "lg"] },
    positive: { control: "inline-radio", options: ["up", "down"] },
  },
} satisfies Meta<typeof Statistic>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Dashboard: Story = {
  render: () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <Statistic label="Học sinh đang học" value={1248} delta={12.5} deltaSuffix="%" deltaLabel="so với tháng trước" />
      </Card>
      <Card>
        <Statistic label="Doanh thu" value={48_500_000} suffix="đ" delta={-4} deltaSuffix="%" deltaLabel="so với tháng trước" />
      </Card>
      <Card>
        <Statistic label="Bài nộp trễ" value={6} delta={-3} positive="down" deltaLabel="so với tuần trước" />
      </Card>
      <Card>
        <Statistic label="Điểm trung bình" value={7.85} decimals={2} delta={0} />
      </Card>
      <Card>
        <Statistic label="Đang tải" loading />
      </Card>
      <Card>
        <Countdown label="Kết thúc bài thi sau" target={Date.now() + 45 * 60_000} />
      </Card>
      <Card>
        <Countdown label="Khai giảng sau" target={Date.now() + 3 * 86_400_000 + 5_400_000} />
      </Card>
    </div>
  ),
};
