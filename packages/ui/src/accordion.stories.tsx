import type { Meta, StoryObj } from "@storybook/react-vite";

import { Accordion } from "./accordion";

const faq = [
  { value: "fee", title: "Học phí gồm những gì?", content: "Toàn bộ bài học, bài tập và bài kiểm tra của khoá, không giới hạn thời gian." },
  { value: "refund", title: "Hoàn tiền thế nào?", content: "Trong 7 ngày đầu, nếu chưa học quá 3 bài, bạn được hoàn toàn bộ học phí." },
  { value: "device", title: "Học trên mấy thiết bị?", content: "Tối đa 3 thiết bị cùng một tài khoản." },
  { value: "old", title: "Khoá cũ (ngừng bán)", content: "—", disabled: true },
];

const meta = {
  title: "Display/Accordion",
  component: Accordion,
  args: { items: faq, defaultValue: ["fee"], multiple: false, variant: "bordered" },
  argTypes: { variant: { control: "inline-radio", options: ["bordered", "borderless"] } },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Multiple: Story = { args: { multiple: true, defaultValue: ["fee", "refund"] } };

export const Borderless: Story = { args: { variant: "borderless" } };

export const Nested: Story = {
  args: {
    items: [
      {
        value: "ch1",
        title: "Chương 1 · Số tự nhiên",
        content: (
          <Accordion
            variant="borderless"
            headingLevel={4}
            items={[
              { value: "b1", title: "Bài 1 · Tập hợp", content: "Khái niệm tập hợp, phần tử, cách viết." },
              { value: "b2", title: "Bài 2 · Phép cộng và phép trừ", content: "Tính chất giao hoán, kết hợp." },
            ]}
          />
        ),
      },
      { value: "ch2", title: "Chương 2 · Phân số", content: "Phân số bằng nhau, rút gọn, quy đồng." },
    ],
    defaultValue: ["ch1"],
  },
};
