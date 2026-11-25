import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Affix } from "./affix";
import { Button } from "./button";
import { cn } from "./cn";

const meta = {
  title: "Foundations/Affix",
  component: Affix,
  args: { children: null, top: 0 },
} satisfies Meta<typeof Affix>;

export default meta;
type Story = StoryObj<typeof meta>;

const lines = Array.from({ length: 40 }, (_, i) => `Câu ${i + 1}. Đọc kỹ đề và trả lời.`);

export const TopToolbar: Story = {
  render: (args) => {
    const [stuck, setStuck] = useState(false);
    return (
      <div className="max-w-app">
        <p className="mb-4 text-body text-ink-soft">Cuộn xuống: thanh công cụ dính ở mép trên.</p>
        <Affix top={args.top} onAffixChange={setStuck}>
          <div className={cn("flex items-center justify-between rounded-lg border border-rule bg-paper-card p-3", stuck && "shadow-2")}>
            <span className="text-label text-ink">Đề kiểm tra 15 phút</span>
            <Button size="sm">Nộp bài</Button>
          </div>
        </Affix>
        {lines.map((l) => (
          <p key={l} className="py-2 text-body text-ink-soft">
            {l}
          </p>
        ))}
      </div>
    );
  },
};

export const BottomSaveBar: Story = {
  render: () => (
    <div className="max-w-app">
      {lines.map((l) => (
        <p key={l} className="py-2 text-body text-ink-soft">
          {l}
        </p>
      ))}
      <Affix bottom={16}>
        <div className="flex justify-end gap-2 rounded-lg border border-rule bg-paper-card p-3 shadow-3">
          <Button variant="secondary">Huỷ</Button>
          <Button>Lưu</Button>
        </div>
      </Affix>
    </div>
  ),
};
