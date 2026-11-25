import type { Meta, StoryObj } from "@storybook/react-vite";

import { RadioGroup } from "./radio-group";

const plans = [
  { value: "thang", label: "Theo tháng", description: "99.000 ₫ mỗi tháng, huỷ bất cứ lúc nào" },
  { value: "nam", label: "Theo năm", description: "990.000 ₫ mỗi năm — tiết kiệm 2 tháng" },
  { value: "tron-doi", label: "Trọn đời", description: "Tạm ngừng bán", disabled: true },
];

const meta = {
  title: "Inputs/RadioGroup",
  component: RadioGroup,
  args: { label: "Chọn gói học", options: plans, layout: "list" },
  argTypes: { layout: { control: "inline-radio", options: ["list", "cards", "buttons"] }, size: { control: "inline-radio", options: ["sm", "md"] } },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = { args: { defaultValue: "thang" } };

export const Cards: Story = { args: { layout: "cards", defaultValue: "nam" } };

export const CardsWithError: Story = { args: { layout: "cards", error: "Chọn một gói để tiếp tục" } };

const periods = [
  { value: "ngay", label: "Ngày" },
  { value: "tuan", label: "Tuần" },
  { value: "thang", label: "Tháng" },
  { value: "nam", label: "Năm", disabled: true },
];

/** `layout="buttons"`: joined buttons for a few short options inside a form. */
export const Buttons: Story = {
  args: { label: "Xem báo cáo theo", layout: "buttons", options: periods, defaultValue: "tuan" },
  render: (args) => (
    <div className="flex flex-col gap-5">
      <RadioGroup {...args} />
      <RadioGroup {...args} label="Nhỏ (sm)" size="sm" />
      <RadioGroup {...args} label="Có lỗi" defaultValue={null} error="Chọn một khoảng thời gian" />
    </div>
  ),
};
