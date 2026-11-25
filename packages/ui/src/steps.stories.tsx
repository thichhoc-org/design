import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Steps } from "./steps";

const items = [
  { title: "Tài khoản", description: "Email và mật khẩu" },
  { title: "Hồ sơ", description: "Tên, trường, lớp" },
  { title: "Gói học" },
  { title: "Thanh toán" },
];

const meta = {
  title: "Navigation/Steps",
  component: Steps,
  args: { items, current: 1, label: "Đăng ký" },
  argTypes: {
    status: { control: "inline-radio", options: ["wait", "process", "finish", "error"] },
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    variant: { control: "inline-radio", options: ["number", "dot"] },
  },
} satisfies Meta<typeof Steps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = { args: { orientation: "vertical" } };

export const Error: Story = { args: { status: "error", current: 2 } };

export const Dots: Story = { args: { variant: "dot" } };

export const Clickable: Story = {
  render: (args) => {
    const [current, setCurrent] = useState(1);
    return <Steps {...args} current={current} onChange={setCurrent} />;
  },
};
