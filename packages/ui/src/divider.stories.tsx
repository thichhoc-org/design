import type { Meta, StoryObj } from "@storybook/react-vite";

import { Divider } from "./divider";

const meta = {
  title: "Foundations/Divider",
  component: Divider,
  args: { orientation: "horizontal", dashed: false, labelAlign: "center" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    labelAlign: { control: "inline-radio", options: ["start", "center", "end"] },
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { children: "hoặc" } };

export const All: Story = {
  render: () => (
    <div className="max-w-app text-ink-soft">
      <p>Trên</p>
      <Divider />
      <p>Giữa</p>
      <Divider dashed />
      <Divider>hoặc</Divider>
      <Divider dashed labelAlign="start">
        Phần tự luận
      </Divider>
      <div className="flex items-center text-label text-ink">
        <span>Sửa</span>
        <Divider orientation="vertical" />
        <span>Xoá</span>
      </div>
    </div>
  ),
};
