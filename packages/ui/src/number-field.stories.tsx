import type { Meta, StoryObj } from "@storybook/react-vite";

import { NumberField } from "./number-field";
import { ThemeProvider } from "./theme-provider";

const meta = {
  title: "Inputs/NumberField",
  component: NumberField,
  args: { label: "Số học sinh", defaultValue: 32, min: 1, max: 60 },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Formats: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <NumberField label="Học phí mỗi tháng" currency defaultValue={1500000} step={50000} min={0} />
      <NumberField label="Điểm trung bình" decimals={1} step={0.5} min={0} max={10} defaultValue={8.5} />
      <NumberField label="Số buổi" stepper={false} defaultValue={12} hint="Không có nút tăng giảm" />
      <NumberField label="Số câu" size="sm" defaultValue={10} />
      <NumberField label="Cân nặng" suffix="kg" decimals={1} defaultValue={42.5} error="Nhập trong khoảng 10–150" />
      <ThemeProvider locale="en" scoped>
        <NumberField label="Price" defaultValue={1234567.5} decimals={2} />
      </ThemeProvider>
    </div>
  ),
};
