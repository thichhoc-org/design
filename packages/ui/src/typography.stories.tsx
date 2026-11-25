import type { Meta, StoryObj } from "@storybook/react-vite";

import { Heading, Paragraph, Text } from "./typography";

const meta = {
  title: "Foundations/Typography",
  component: Paragraph,
  args: {
    children:
      "Học sinh đọc kỹ đề bài, gạch chân dữ kiện, rồi mới bắt đầu tính. Bài toán có nhiều bước nên cần trình bày rõ ràng từng bước một để giáo viên dễ chấm và để chính mình dễ soát lại.",
    maxLines: 2,
    expandable: true,
    size: "body",
    tone: "normal",
  },
  argTypes: {
    size: { control: "select", options: ["lead", "body", "reading", "label", "small", "caption"] },
    tone: { control: "select", options: ["normal", "muted", "accent", "success", "warning", "danger"] },
  },
} satisfies Meta<typeof Paragraph>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ParagraphPlayground: Story = {
  render: (args) => (
    <div className="max-w-reader">
      <Paragraph {...args} />
    </div>
  ),
};

export const Headings: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Heading level={1} size="display">
        Học mà vui
      </Heading>
      <Heading level={1}>Tiêu đề trang</Heading>
      <Heading level={2}>Mục của bài</Heading>
      <Heading level={3}>Nhóm thẻ</Heading>
      <Heading level={4}>Tiêu đề thẻ</Heading>
      <Heading level={2} size="h3">
        h2 ở cỡ h3
      </Heading>
    </div>
  ),
};

export const InlineText: Story = {
  render: () => (
    <div className="flex max-w-reader flex-col gap-3">
      <Paragraph>
        Nhấn <Text kbd>Ctrl</Text> + <Text kbd>K</Text> để tìm <Text mark>bài học</Text>, rồi chạy{" "}
        <Text code>npm test</Text>.
      </Paragraph>
      <Paragraph>
        <Text tone="success" strong>
          Đúng
        </Text>{" "}
        ·{" "}
        <Text tone="danger" strong>
          Sai
        </Text>{" "}
        · <Text tone="warning">Sắp hết hạn</Text> · <Text tone="muted">Phụ</Text> · <Text strong>Nhấn mạnh</Text>
      </Paragraph>
      <Paragraph>
        Mã lớp: <Text copyable>7A-2026</Text>
      </Paragraph>
      <div className="w-48">
        <Text ellipsis>Một dòng rất dài bị cắt bằng dấu ba chấm ở cuối</Text>
      </div>
      <Paragraph size="small" tone="muted" copyable={{ text: "https://thichhoc.com/l/7a" }}>
        Liên kết mời vào lớp
      </Paragraph>
    </div>
  ),
};
