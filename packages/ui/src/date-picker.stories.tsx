import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { DatePicker, DateRangePicker } from "./date-picker";
import type { DateRange } from "./dates";

const meta = {
  title: "Inputs/DatePicker",
  component: DatePicker,
  args: { label: "Ngày sinh" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Type dd/mm/yyyy or pick from the calendar. Weeks start on Monday. */
export const Playground: Story = {};

export const Types: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <DatePicker label="Ngày" defaultValue={new Date(2026, 10, 26)} hint="Gõ dd/mm/yyyy hoặc chọn trên lịch" />
      <DatePicker label="Tuần" type="week" />
      <DatePicker label="Tháng" type="month" defaultValue={new Date(2026, 10, 1)} />
      <DatePicker label="Quý" type="quarter" />
      <DatePicker label="Năm học" type="year" />
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <DatePicker label="Ngày thi" min={new Date(2026, 11, 1)} max={new Date(2026, 11, 31)} hint="Chỉ trong tháng 12" />
      <DatePicker label="Ngày học" isDateDisabled={(d) => d.getDay() === 0} hint="Chủ Nhật nghỉ" />
      <DatePicker label="Ngày sinh" error="Chọn ngày sinh" />
      <DatePicker label="Ngày nhập học" defaultValue={new Date(2025, 8, 5)} readOnly />
      <DatePicker label="Ngày nhập học" defaultValue={new Date(2025, 8, 5)} disabled />
      <DatePicker label="Ngày" size="sm" variant="filled" presets={["today", "yesterday"]} />
    </div>
  ),
};

function RangeDemo() {
  const [range, setRange] = useState<DateRange>([null, null]);
  return (
    <DateRangePicker
      label="Thời gian báo cáo"
      value={range}
      onValueChange={setRange}
      presets={["today", "last7Days", "last30Days", "thisWeek", "thisMonth"]}
      hint={range[0] && range[1] ? `${range[0].toLocaleDateString("vi-VN")} → ${range[1].toLocaleDateString("vi-VN")}` : "Chọn hai ngày"}
    />
  );
}

/** Two clicks pick the ends; presets on the side. */
export const Range: Story = { render: () => <RangeDemo /> };

export const NativeOnPhones: Story = {
  name: "Native picker",
  render: () => <DatePicker label="Ngày sinh" native hint="native: the browser's own picker (auto on phones)" />,
};
