import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import type { TreeItem } from "./tree";
import { TreeSelect } from "./tree-select";

const curriculum: TreeItem[] = [
  {
    value: "c1",
    label: "Chương 1. Số tự nhiên",
    children: [
      { value: "b1", label: "Bài 1. Tập hợp" },
      { value: "b2", label: "Bài 2. Cách ghi số tự nhiên" },
      { value: "b3", label: "Bài 3. Thứ tự trong tập hợp các số tự nhiên" },
    ],
  },
  {
    value: "c2",
    label: "Chương 2. Tính chia hết",
    children: [
      { value: "b4", label: "Bài 4. Quan hệ chia hết" },
      { value: "b5", label: "Bài 5. Dấu hiệu chia hết" },
    ],
  },
  { value: "c3", label: "Chương 3. Số nguyên", isLeaf: false },
];

// TreeSelect's props are a union (single / multiple), which Storybook's args typing cannot follow: render stories.
const meta: Meta<typeof TreeSelect> = {
  title: "Inputs/TreeSelect",
  component: TreeSelect,
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
};

export default meta;
type Story = StoryObj;

export const Single: Story = {
  render: () => <TreeSelect label="Bài học" items={curriculum} placeholder="Chọn bài" clearable />,
};

export const Multiple: Story = {
  render: () => <TreeSelect label="Bài ôn tập" items={curriculum} multiple defaultValue={["b1", "b4"]} maxTags={3} />,
};

export const Checkable: Story = {
  render: () => {
    const [value, setValue] = useState<string[]>(["c1"]);
    return (
      <div className="flex flex-col gap-3">
        <TreeSelect label="Phạm vi bài kiểm tra" items={curriculum} checkable value={value} onValueChange={setValue} hint="Chọn cả chương để lấy mọi bài" />
        <p className="text-small text-ink-faint">Giá trị: {value.join(", ") || "—"}</p>
      </div>
    );
  },
};

export const AsyncChildren: Story = {
  render: () => {
    const [items, setItems] = useState(curriculum);
    return (
      <TreeSelect
        label="Bài học"
        items={items}
        onLoadChildren={(it) =>
          new Promise<void>((resolve) =>
            setTimeout(() => {
              setItems((list) =>
                list.map((x) => (x.value === it.value ? { ...x, children: [{ value: "b6", label: "Bài 6. Tập hợp số nguyên" }] } : x)),
              );
              resolve();
            }, 1000),
          )
        }
      />
    );
  },
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <TreeSelect label="Bài học" items={curriculum} placeholder="Chọn bài" error="Chọn một bài" />
      <TreeSelect label="Bài học" items={curriculum} defaultValue="b2" disabled />
      <TreeSelect label="Bài học" items={curriculum} defaultValue="b2" readOnly size="sm" variant="filled" />
    </div>
  ),
};
