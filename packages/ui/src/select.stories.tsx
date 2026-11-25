import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { useEffect, useState } from "react";

import { Select, type PlainSingleSelectProps } from "./select";
import { textMatches } from "./text-match";

const grades = [
  { value: "6", label: "Lớp 6" },
  { value: "7", label: "Lớp 7" },
  { value: "8", label: "Lớp 8" },
  { value: "9", label: "Lớp 9", disabled: true },
];

const subjects = [
  { value: "toan", label: "Toán", group: "Tự nhiên" },
  { value: "ly", label: "Vật lý", group: "Tự nhiên" },
  { value: "hoa", label: "Hoá học", group: "Tự nhiên" },
  { value: "sinh", label: "Sinh học", group: "Tự nhiên" },
  { value: "van", label: "Ngữ văn", group: "Xã hội" },
  { value: "su", label: "Lịch sử", group: "Xã hội" },
  { value: "dia", label: "Địa lý", group: "Xã hội" },
  { value: "anh", label: "Tiếng Anh", group: "Ngoại ngữ", description: "Hệ 10 năm" },
];

const meta = {
  title: "Inputs/Select",
  // The single-value props drive the controls; the stories below show the other modes.
  component: Select as ComponentType<PlainSingleSelectProps>,
  args: { label: "Khối lớp", options: grades, placeholder: "Chọn khối lớp" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<PlainSingleSelectProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <Select label="Khối lớp" options={grades} placeholder="Chọn khối lớp" hint="Lớp 9 mở vào tháng sau" />
      <Select label="Khối lớp" options={grades} defaultValue="7" />
      <Select label="Khối lớp" options={grades} placeholder="Chọn khối lớp" error="Chọn một khối lớp" />
      <Select label="Khối lớp" options={grades} defaultValue="6" disabled />
    </div>
  ),
};

/** Sizes and variants shared with the text fields; a clear button. */
export const SizesAndVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <Select label="Nhỏ" size="sm" options={grades} defaultValue="6" clearable />
      <Select label="Vừa, nền xám" variant="filled" options={grades} defaultValue="7" />
      <Select label="Lớn, không viền" size="lg" variant="borderless" options={grades} placeholder="Chọn khối lớp" />
    </div>
  ),
};

/** Chips; the menu stays open while picking; Backspace removes the last chip. */
export const Multiple: Story = {
  render: () => {
    const [value, setValue] = useState<string[]>(["toan", "van"]);
    return (
      <Select
        label="Môn dạy"
        multiple
        options={subjects}
        value={value}
        onValueChange={setValue}
        placeholder="Chọn môn"
        maxTags={3}
        clearable
        hint="Hơn ba môn thì gộp thành +n"
      />
    );
  },
};

/** Tags mode: `multiple` + `creatable` — anything typed becomes a value. */
export const Tags: Story = {
  render: () => (
    <Select
      label="Nhãn bài tập"
      multiple
      creatable
      options={[
        { value: "on-tap", label: "Ôn tập" },
        { value: "nang-cao", label: "Nâng cao" },
      ]}
      placeholder="Gõ rồi Enter để thêm"
    />
  ),
};

/** Search without accents ("ly" finds "Vật lý"); options under group headings. */
export const SearchableWithGroups: Story = {
  render: () => <Select label="Môn học" searchable options={subjects} placeholder="Gõ để tìm" />,
};

/** The server filters: `onSearch` replaces the options while `loading`. */
export const Async: Story = {
  render: () => {
    const all = ["THCS Lê Lợi", "THPT Lê Quý Đôn", "THCS Nguyễn Du", "THPT Nguyễn Thị Minh Khai", "Tiểu học Đặng Trần Côn"];
    const [query, setQuery] = useState("");
    const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      setLoading(true);
      const t = setTimeout(() => {
        setOptions(all.filter((s) => textMatches(s, query)).map((s) => ({ value: s, label: s })));
        setLoading(false);
      }, 600);
      return () => clearTimeout(t);
    }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
    return <Select label="Trường học" options={options} onSearch={setQuery} loading={loading} placeholder="Gõ tên trường" />;
  },
};

const students = Array.from({ length: 10_000 }, (_, i) => ({
  value: String(i + 1),
  label: `Học sinh ${String(i + 1).padStart(5, "0")}`,
}));

/** 10 000 options: only the rows in view are rendered (on by default above 100). */
export const LongList: Story = {
  render: () => <Select label="Học sinh" options={students} placeholder="Tìm trong 10 000 học sinh" />,
};
