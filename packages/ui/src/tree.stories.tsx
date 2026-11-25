import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Badge } from "./badge";
import { Tree, type TreeItem, type TreeMove } from "./tree";

const curriculum: TreeItem[] = [
  {
    value: "toan6",
    label: "Toán 6",
    children: [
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
          { value: "b5", label: "Bài 5. Dấu hiệu chia hết", disabled: true },
        ],
      },
    ],
  },
  { value: "van6", label: "Ngữ văn 6", isLeaf: false },
];

const meta = {
  title: "Data display/Tree",
  component: Tree,
  args: { label: "Chương trình học", items: curriculum, defaultExpanded: ["toan6", "c1"] },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Checkable: Story = {
  args: { checkable: true, selectionMode: "none", defaultChecked: ["b1", "b2"], defaultExpanded: ["toan6", "c1", "c2"] },
};

export const WithBadges: Story = {
  args: {
    renderLabel: (item) => (
      <span className="flex items-center gap-2">
        {item.label}
        {item.value === "b2" && <Badge tone="accent">Mới</Badge>}
      </span>
    ),
  },
};

export const AsyncChildren: Story = {
  render: () => {
    const [items, setItems] = useState(curriculum);
    return (
      <Tree
        label="Chương trình học"
        items={items}
        onLoadChildren={(it) =>
          new Promise<void>((resolve) =>
            setTimeout(() => {
              setItems((list) =>
                list.map((x) =>
                  x.value === it.value
                    ? { ...x, children: [{ value: "v1", label: "Bài 1. Tôi và các bạn" }, { value: "v2", label: "Bài 2. Gõ cửa trái tim" }] }
                    : x,
                ),
              );
              resolve();
            }, 1200),
          )
        }
      />
    );
  },
};

/** Moves `value` before / after / inside `target` in a copy of `items`. */
function applyMove(items: TreeItem[], { value, target, position }: TreeMove): TreeItem[] {
  let moving: TreeItem | undefined;
  const without = (list: readonly TreeItem[]): TreeItem[] =>
    list.flatMap((it) => {
      if (it.value === value) {
        moving = it;
        return [];
      }
      return [it.children ? { ...it, children: without(it.children) } : it];
    });
  const insert = (list: readonly TreeItem[]): TreeItem[] =>
    list.flatMap((it) => {
      if (it.value === target) {
        if (position === "inside") return [{ ...it, children: [...(it.children ?? []), moving!] }];
        return position === "before" ? [moving!, it] : [it, moving!];
      }
      return [it.children ? { ...it, children: insert(it.children) } : it];
    });
  const rest = without(items);
  return moving ? insert(rest) : items;
}

export const Draggable: Story = {
  render: () => {
    const [items, setItems] = useState(curriculum);
    return (
      <Tree
        label="Sắp xếp bài học"
        items={items}
        defaultExpanded={["toan6", "c1", "c2"]}
        draggable
        onMove={(move) => setItems((list) => applyMove(list, move))}
      />
    );
  },
};

const many: TreeItem[] = Array.from({ length: 100 }, (_, i) => ({
  value: `k${i}`,
  label: `Khối ${i + 1}`,
  children: Array.from({ length: 100 }, (_, j) => ({ value: `k${i}-${j}`, label: `Lớp ${i + 1}.${j + 1}` })),
}));

export const Virtual10000: Story = {
  name: "Virtual (10 000 rows)",
  args: { label: "Mười nghìn lớp", items: many, height: 440, defaultExpanded: many.map((k) => k.value) },
};

export const Search: Story = {
  render: () => {
    const [q, setQ] = useState("chia het");
    return (
      <div className="flex flex-col gap-3">
        <input aria-label="Tìm" value={q} onChange={(e) => setQ(e.target.value)} className="h-control-md rounded-md border border-rule-strong bg-paper-card px-3" />
        <Tree label="Chương trình học" items={curriculum} query={q} />
      </div>
    );
  },
};
