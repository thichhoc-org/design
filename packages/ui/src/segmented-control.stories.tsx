import type { Meta, StoryObj } from "@storybook/react-vite";

import { SegmentedControl } from "./segmented-control";

const views = [
  { value: "tuan", label: "Tuần" },
  { value: "thang", label: "Tháng" },
  { value: "nam", label: "Năm" },
];

const meta = {
  title: "Inputs/SegmentedControl",
  component: SegmentedControl,
  args: { label: "Xem tiến độ theo", options: views, size: "md" },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md"] } },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex max-w-app flex-col items-start gap-4">
      <SegmentedControl label="Xem tiến độ theo" options={views} defaultValue="thang" />
      <SegmentedControl label="Xem tiến độ theo" options={views} size="sm" />
      <SegmentedControl
        label="Hiển thị"
        options={[
          { value: "luoi", label: "Lưới" },
          { value: "danh-sach", label: "Danh sách" },
        ]}
        expand
      />
      <SegmentedControl
        label="Môn"
        options={[
          { value: "toan", label: "Toán" },
          { value: "van", label: "Văn" },
          { value: "anh", label: "Tiếng Anh", disabled: true },
        ]}
      />
    </div>
  ),
};
