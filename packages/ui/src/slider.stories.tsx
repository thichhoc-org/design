import type { Meta, StoryObj } from "@storybook/react-vite";

import { Slider } from "./slider";

const meta = {
  title: "Inputs/Slider",
  component: Slider,
  args: { label: "Âm lượng", defaultValue: 40 },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const vnd = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} đ`;

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Slider label="Độ khó" defaultValue={50} step={25} marks={[{ value: 0, label: "Dễ" }, { value: 25 }, { value: 50, label: "Vừa" }, { value: 75 }, { value: 100, label: "Khó" }]} />
      <Slider label="Học phí" defaultValue={[200_000, 800_000]} min={0} max={1_000_000} step={50_000} format={vnd} hint="Kéo hai đầu để chọn khoảng" />
      <Slider label="Tốc độ đọc" defaultValue={1} min={0.5} max={2} step={0.25} format={(v) => `${String(v).replace(".", ",")}×`} showValue="always" />
      <Slider label="Không đổi được" defaultValue={30} disabled />
      <Slider label="Mục tiêu mỗi ngày" defaultValue={5} max={60} error="Ít nhất 10 phút mỗi ngày" />
    </div>
  ),
};

export const Vertical: Story = {
  render: () => (
    <div className="flex gap-10">
      <Slider label="Âm lượng" orientation="vertical" defaultValue={60} />
      <Slider label="Khoảng" orientation="vertical" defaultValue={[20, 70]} showValue="always" />
    </div>
  ),
};
