import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";

import { Autocomplete } from "./autocomplete";
import { textMatches } from "./text-match";

const schools = [
  "THCS Lê Lợi",
  "THPT Lê Quý Đôn",
  "THCS Nguyễn Du",
  "THPT Nguyễn Thị Minh Khai",
  { value: "THPT Lê Lợi", description: "Quận 3, TP. Hồ Chí Minh" },
  "Tiểu học Đặng Trần Côn",
];

const meta = {
  title: "Inputs/Autocomplete",
  component: Autocomplete,
  args: { label: "Trường học", options: schools, placeholder: "Gõ không dấu cũng được: le loi" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Autocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** The server filters: `filter={null}`, options replaced as the text changes. */
export const Async: Story = {
  render: (args) => {
    const [query, setQuery] = useState("");
    const [options, setOptions] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      if (!query) return setOptions([]);
      setLoading(true);
      const t = setTimeout(() => {
        setOptions(schools.map((s) => (typeof s === "string" ? s : s.value)).filter((s) => textMatches(s, query)));
        setLoading(false);
      }, 600);
      return () => clearTimeout(t);
    }, [query]);
    return (
      <Autocomplete {...args} options={options} filter={null} loading={loading} value={query} onValueChange={setQuery} clearable />
    );
  },
};
