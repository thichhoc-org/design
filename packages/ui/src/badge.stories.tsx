import type { Meta, StoryObj } from "@storybook/react-vite";
import { Check } from "lucide-react";

import { Badge, type BadgeTone } from "./badge";

const tones: { tone: BadgeTone; text: string }[] = [
  { tone: "neutral", text: "Bản nháp" },
  { tone: "accent", text: "Mới" },
  { tone: "success", text: "Đã nộp" },
  { tone: "warning", text: "Sắp hết hạn" },
  { tone: "danger", text: "Quá hạn" },
];

const meta = {
  title: "Display/Badge",
  component: Badge,
  args: { children: "Mới", tone: "accent", emphasis: "soft" },
  argTypes: {
    tone: { control: "inline-radio", options: ["neutral", "accent", "success", "warning", "danger"] },
    emphasis: { control: "inline-radio", options: ["soft", "solid"] },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {tones.map((t) => (
          <Badge key={t.tone} tone={t.tone}>
            {t.text}
          </Badge>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {tones.map((t) => (
          <Badge key={t.tone} tone={t.tone} emphasis="solid">
            {t.text}
          </Badge>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="success" icon={<Check />}>
          Đã xác minh
        </Badge>
      </div>
    </div>
  ),
};
