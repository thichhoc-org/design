import type { Meta, StoryObj } from "@storybook/react-vite";

import { Mentions } from "./mentions";

const people = [
  { value: "lan.anh", label: "Nguyễn Lan Anh", description: "Giáo viên Toán" },
  { value: "lan.huong", label: "Trần Lan Hương", description: "Phụ huynh" },
  { value: "minh", label: "Đặng Minh", description: "Học sinh 7A" },
];
const topics = [
  { value: "phan-so", label: "phân số" },
  { value: "hinh-hoc", label: "hình học" },
];

const meta = {
  title: "Inputs/Mentions",
  component: Mentions,
  args: {
    label: "Bình luận",
    placeholder: "Gõ @ để nhắc tên, # để gắn chủ đề",
    sources: { "@": people, "#": topics },
  },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Mentions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithCounter: Story = { args: { counter: true, maxLength: 280, hint: "Mọi người trong lớp đều thấy" } };
