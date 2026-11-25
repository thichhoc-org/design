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
  argTypes: { side: { control: "inline-radio", options: ["bottom", "end"] } },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bottom: Story = {
  args: { defaultOpen: true, trigger: <Button variant="secondary">Bộ lọc</Button>, children: filters },
};

export const End: Story = {
  args: { side: "end", trigger: <Button variant="secondary">Bộ lọc</Button>, children: filters },
};
