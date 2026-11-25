import type { Meta, StoryObj } from "@storybook/react-vite";

import { TimePicker, TimeRangePicker } from "./time-picker";

const meta = {
  title: "Inputs/TimePicker",
  component: TimePicker,
  args: { label: "Giờ vào lớp" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 24-hour; type "7h30" or pick a slot. */
export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <TimePicker label="Giờ vào lớp" defaultValue="07:30" step={30} min="06:00" max="18:00" hint="Mỗi 30 phút, 06:00–18:00" />
      <TimePicker label="Giờ hẹn" error="Chọn giờ hẹn" />
      <TimePicker label="Giờ học" defaultValue="13:45" disabled />
      <TimeRangePicker label="Ca học" defaultValue={["07:00", "09:00"]} step={30} min="06:00" max="22:00" />
    </div>
  ),
};
