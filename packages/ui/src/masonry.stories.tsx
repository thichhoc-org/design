import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { Card } from "./card";
import { Masonry } from "./masonry";

const meta = {
  title: "Layout/Masonry",
  component: Masonry,
  args: { children: null, gap: "md" },
  argTypes: { gap: { control: "inline-radio", options: ["none", "xs", "sm", "md", "lg", "xl"] } },
} satisfies Meta<typeof Masonry>;

export default meta;
type Story = StoryObj<typeof meta>;

const courses = [
  ["Toán lớp 6", "36 bài học, từ số tự nhiên đến hình học phẳng."],
  ["Tiếng Anh giao tiếp", "Mỗi ngày 15 phút."],
  ["Ngữ văn lớp 9", "Ôn thi vào lớp 10: nghị luận xã hội, nghị luận văn học, đọc hiểu, và 20 đề luyện có lời giải chi tiết."],
  ["Vật lý", "Chuyển động, lực, năng lượng."],
  ["Lập trình Python", "Biến, vòng lặp, hàm, rồi một trò chơi nhỏ tự viết từ đầu đến cuối."],
  ["Hoá học", "Bảng tuần hoàn."],
  ["Lịch sử Việt Nam", "Từ thời dựng nước đến thời đại Hồ Chí Minh, qua những câu chuyện và bản đồ."],
] as const;

export const CardWall: Story = {
  render: (args) => (
    <Masonry {...args} className="max-w-page">
      {courses.map(([title, body], i) => (
        <Card key={title} padding="lg">
          <div className="flex flex-col gap-2">
            {i % 3 === 0 && <Badge tone="accent">Mới</Badge>}
            <h3 className="text-title text-ink">{title}</h3>
            <p className="text-body text-ink-soft">{body}</p>
          </div>
        </Card>
      ))}
    </Masonry>
  ),
};

export const AtMostTwoColumns: Story = {
  ...CardWall,
  args: { children: null, maxColumns: 2 },
};
