import type { Meta, StoryObj } from "@storybook/react-vite";
import { CircleCheck, FileUp, MessageSquare } from "lucide-react";

import { Timeline } from "./timeline";

const history = [
  { time: "08:30 · Hôm nay", title: "Nộp bài tập 3", content: "Trễ 10 phút.", tone: "warning" as const, dot: <FileUp /> },
  { time: "09:15", title: "Thầy Đức nhận xét", content: "“Cách giải câu 4 rất gọn.”", tone: "accent" as const, dot: <MessageSquare /> },
  { time: "10:00", title: "Đã chấm: 9 điểm", tone: "success" as const, dot: <CircleCheck /> },
  { time: "Hôm qua", title: "Mở bài tập 3", tone: "neutral" as const },
];

const meta = {
  title: "Display/Timeline",
  component: Timeline,
  args: { items: history, mode: "start", pending: false, label: "Lịch sử bài nộp" },
  argTypes: { mode: { control: "inline-radio", options: ["start", "alternate"] } },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Alternate: Story = { args: { mode: "alternate" } };

export const Pending: Story = { args: { pending: "Đang chờ phụ huynh xác nhận…" } };
