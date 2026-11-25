import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { SearchField } from "./search-field";

const meta = {
  title: "Inputs/SearchField",
  component: SearchField,
  args: { placeholder: "Tìm bài học, lớp, học sinh…" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const RecentAndLoading: Story = {
  render: (args) => {
    const [loading, setLoading] = useState(false);
    return (
      <SearchField
        {...args}
        recent={["phân số", "hình học", "lớp 7A"]}
        loading={loading}
        onSearch={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 1500);
        }}
      />
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <SearchField size="sm" variant="filled" placeholder="Lọc" />
      <SearchField label="Tìm trong thư viện" hideLabel={false} size="lg" placeholder="Tên sách, tác giả…" />
    </div>
  ),
};
