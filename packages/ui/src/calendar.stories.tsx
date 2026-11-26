import type { Meta, StoryObj } from "@storybook/react-vite";

import { Calendar, type CalendarEvent } from "./calendar";

const day = (d: number, m = 11) => new Date(2026, m - 1, d);

const schedule: CalendarEvent[] = [
  { id: "1", date: day(2), title: "Toán 6A", tone: "accent" },
  { id: "2", date: day(4), title: "Ngữ văn 7B", tone: "success" },
  { id: "3", date: day(11), title: "Họp phụ huynh", tone: "warning" },
  { id: "4", date: day(20), title: "Ngày Nhà giáo", tone: "danger" },
  { id: "5", date: day(26), title: "Toán 6A", tone: "accent" },
  { id: "6", date: day(26), title: "Tiếng Anh 8C" },
  { id: "7", date: day(26), title: "Vật lý 9A", tone: "success" },
  { id: "8", date: day(26), title: "Sinh hoạt lớp", tone: "neutral" },
  { id: "9", date: day(15, 12), title: "Kiểm tra học kỳ", tone: "danger" },
];

const meta = {
  title: "Data display/Calendar",
  component: Calendar,
  args: { events: schedule, defaultMonth: day(1) },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Month view with event cells; past three, "+n nữa". */
export const Month: Story = {};

/** Events are buttons; the picked day lists them under the grid (the keyboard route). */
export const Clickable: Story = { args: { onEventClick: (e) => alert(e.title) } };

export const Year: Story = { args: { defaultView: "year" } };

/** In a narrow container cells show dots; the picked day lists its events. */
export const Phone: Story = {
  args: { defaultValue: day(26) },
  decorators: [(Story) => <div className="max-w-80">{Story()}</div>],
};
