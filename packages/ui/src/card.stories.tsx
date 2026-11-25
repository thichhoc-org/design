import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { Button } from "./button";
import { Card } from "./card";

const meta = {
  title: "Display/Card",
  component: Card,
  args: { children: "Nội dung thẻ", padding: "md", tone: "card" },
  argTypes: {
    padding: { control: "inline-radio", options: ["md", "lg"] },
    tone: { control: "inline-radio", options: ["card", "shade"] },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => (
    <div className="grid max-w-page gap-4 sm:grid-cols-2">
      <Card padding="lg">
        <div className="flex flex-col gap-2">
          <Badge tone="accent">Mới</Badge>
          <h3 className="font-display text-h3 text-ink">Toán lớp 6</h3>
          <p className="text-body text-ink-soft">36 bài học, từ số tự nhiên đến hình học phẳng.</p>
          <div className="mt-2">
            <Button size="sm">Học thử</Button>
          </div>
        </div>
      </Card>
      <Card tone="shade" padding="lg">
        <h3 className="text-title text-ink">Mẹo học nhanh</h3>
        <p className="mt-1 text-body text-ink-soft">Học 15 phút mỗi ngày hiệu quả hơn 2 tiếng một lần mỗi tuần.</p>
      </Card>
      <Card interactive onClick={() => {}}>
        <h3 className="text-title text-ink">Ngữ văn lớp 7</h3>
        <p className="mt-1 text-small text-ink-faint">Cả thẻ bấm được · 24 bài</p>
      </Card>
      <Card href="#">
        <h3 className="text-title text-ink">Tiếng Anh giao tiếp</h3>
        <p className="mt-1 text-small text-ink-faint">Thẻ là một liên kết · 40 bài</p>
      </Card>
    </div>
  ),
};
