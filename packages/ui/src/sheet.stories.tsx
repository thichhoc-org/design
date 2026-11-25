import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Sheet } from "./sheet";

const filters = (
  <div className="flex flex-col">
    <Checkbox label="Toán" defaultChecked />
    <Checkbox label="Ngữ văn" />
    <Checkbox label="Tiếng Anh" />
    <Button expand className="mt-4">
      Áp dụng
    </Button>
  </div>
);

const meta = {
  title: "Overlays/Sheet",
  component: Sheet,
  args: { title: "Lọc khoá học", side: "bottom" },
  argTypes: {
    side: { control: "inline-radio", options: ["bottom", "end", "top", "start"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bottom: Story = {
  args: { defaultOpen: true, trigger: <Button variant="secondary">Bộ lọc</Button>, children: filters },
};

export const End: Story = {
  args: { side: "end", trigger: <Button variant="secondary">Bộ lọc</Button>, children: filters },
};

/** (#35) The other two sides, a pinned footer and a sheet opened from a sheet. */
export const StartWithFooterAndNested: Story = {
  args: {
    side: "start",
    title: "Mục lục",
    trigger: <Button variant="secondary">Mục lục</Button>,
    actions: (
      <>
        <Button variant="secondary">Đặt lại</Button>
        <Button>Áp dụng</Button>
      </>
    ),
    children: (
      <div className="flex flex-col gap-3">
        <p className="text-body text-ink-soft">Chương 1 · Chương 2 · Chương 3</p>
        <Sheet side="start" title="Chương 2" trigger={<Button variant="ghost">Mở chương 2</Button>}>
          <p className="text-body text-ink-soft">Bài 4 · Bài 5 · Bài 6</p>
        </Sheet>
      </div>
    ),
  },
};

export const Top: Story = {
  args: {
    side: "top",
    size: "md",
    title: "Tìm kiếm",
    trigger: <Button variant="secondary">Tìm</Button>,
    children: <p className="text-body text-ink-soft">Gõ tên bài học, lớp hoặc học sinh.</p>,
  },
};
