import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Cascader, type CascaderOption } from "./cascader";
import { sampleWardsFor, vnDivisionsSample } from "./vn-divisions.sample";

const meta = {
  title: "Inputs/Cascader",
  component: Cascader,
  args: { label: "Địa chỉ", options: vnDivisionsSample, placeholder: "Tỉnh/Thành → Phường/Xã" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Cascader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sample data: the 34 provinces and cities after the 2025 merger, wards only for three cities. Type "ba dinh". */
export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <Cascader label="Địa chỉ" options={vnDivisionsSample} defaultValue={["ha-noi", "ha-noi/ba-dinh"]} clearable />
      <Cascader label="Địa chỉ" options={vnDivisionsSample} error="Chọn phường/xã" />
      <Cascader label="Địa chỉ" options={vnDivisionsSample} defaultValue={["da-nang", "da-nang/hai-chau"]} disabled />
    </div>
  ),
};

/** Provinces without wards load them on open (`onLoadChildren`, 800 ms here). */
export const LoadOnDemand: Story = {
  render: () => {
    const [options, setOptions] = useState<CascaderOption[]>(vnDivisionsSample);
    return (
      <Cascader
        label="Địa chỉ"
        options={options}
        onLoadChildren={async (target) => {
          await new Promise((r) => setTimeout(r, 800));
          setOptions((all) => all.map((o) => (o.value === target.value ? { ...o, children: sampleWardsFor(o) } : o)));
        }}
      />
    );
  },
};

/** `changeOnSelect`: a province alone is a valid answer. */
export const AnyLevel: Story = {
  args: { changeOnSelect: true, label: "Khu vực" },
};
