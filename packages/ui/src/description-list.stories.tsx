import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { DescriptionList } from "./description-list";

const student = [
  { label: "Họ tên", value: "Nguyễn Lan Anh" },
  { label: "Lớp", value: "6A" },
  { label: "Ngày sinh", value: "12/03/2014" },
  { label: "Trạng thái", value: <Badge tone="success">Đang học</Badge> },
  { label: "Phụ huynh", value: "Nguyễn Văn Bình · 0905 123 456" },
  { label: "Địa chỉ", value: "12 Lê Lợi, phường Thuận Hoá, Huế", span: 2 },
];

const meta = {
  title: "Display/DescriptionList",
  component: DescriptionList,
  args: { title: "Thông tin học sinh", items: student, layout: "vertical", bordered: false },
  argTypes: { layout: { control: "inline-radio", options: ["vertical", "horizontal"] } },
} satisfies Meta<typeof DescriptionList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Bordered: Story = { args: { bordered: true } };

export const HorizontalBordered: Story = { args: { bordered: true, layout: "horizontal", columns: { base: 1, md: 2 } } };
