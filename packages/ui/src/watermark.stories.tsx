import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "./card";
import { Heading, Paragraph } from "./typography";
import { Watermark } from "./watermark";

const meta = {
  title: "Foundations/Watermark",
  component: Watermark,
  args: { fixed: false },
} satisfies Meta<typeof Watermark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ExamPreview: Story = {
  render: (args) => (
    <Watermark {...args} className="max-w-app">
      <Card padding="lg">
        <Heading level={2} size="h3">
          Đề kiểm tra 15 phút
        </Heading>
        <Paragraph>Câu 1. Tính 12 × 8.</Paragraph>
        <Paragraph>Câu 2. Viết số lớn nhất có ba chữ số.</Paragraph>
        <Paragraph>Câu 3. So sánh 3/4 và 5/8.</Paragraph>
      </Card>
    </Watermark>
  ),
};

export const CustomText: Story = { ...ExamPreview, args: { text: "Bản nháp" } };
