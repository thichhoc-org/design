import type { Meta, StoryObj } from "@storybook/react-vite";
import { Hash } from "lucide-react";
import { useState } from "react";

import { Tag, type TagTone } from "./tag";

const meta = {
  title: "Display/Tag",
  component: Tag,
  args: { children: "Toán", tone: "neutral" },
  argTypes: { tone: { control: "inline-radio", options: ["neutral", "accent", "success", "warning", "danger"] } },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const tones: { tone: TagTone; text: string }[] = [
  { tone: "neutral", text: "Toán" },
  { tone: "accent", text: "Lớp 6" },
  { tone: "success", text: "Miễn phí" },
  { tone: "warning", text: "Sắp đóng" },
  { tone: "danger", text: "Khó" },
];

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {tones.map((t) => (
        <Tag key={t.tone} tone={t.tone}>
          {t.text}
        </Tag>
      ))}
      <Tag icon={<Hash />}>hinh-hoc</Tag>
      <Tag disabled>Đã ẩn</Tag>
    </div>
  ),
};

export const Closable: Story = {
  render: function Render() {
    const [tags, setTags] = useState(["Hình học", "Phân số", "Lớp 6", "Ôn thi"]);
    return (
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <Tag key={t} onClose={() => setTags(tags.filter((x) => x !== t))}>
            {t}
          </Tag>
        ))}
      </div>
    );
  },
};

export const Checkable: Story = {
  render: function Render() {
    const [on, setOn] = useState<string[]>(["Miễn phí"]);
    return (
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc khoá học">
        {["Miễn phí", "Có chứng chỉ", "Dưới 1 giờ", "Mới"].map((t) => (
          <Tag key={t} checked={on.includes(t)} onCheckedChange={(c) => setOn(c ? [...on, t] : on.filter((x) => x !== t))}>
            {t}
          </Tag>
        ))}
      </div>
    );
  },
};
