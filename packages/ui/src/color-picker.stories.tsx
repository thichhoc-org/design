import type { Meta, StoryObj } from "@storybook/react-vite";

import { ColorPicker } from "./color-picker";

const meta = {
  title: "Inputs/ColorPicker",
  component: ColorPicker,
  args: { label: "Màu của lớp", hint: "Dùng để nhận ra lớp trên lịch" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const PresetsOnly: Story = { args: { label: "Màu nhãn", allowCustom: false } };

export const CustomValue: Story = { args: { label: "Màu thẻ", defaultValue: "#7c3aed" } };

export const WithError: Story = { args: { error: "Chọn một màu cho lớp" } };

export const Disabled: Story = { args: { disabled: true } };
