import type { Meta, StoryObj } from "@storybook/react-vite";

import { Rating } from "./rating";

const meta = {
  title: "Inputs/Rating",
  component: Rating,
  args: { label: "Đánh giá bài học", defaultValue: 4 },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md", "lg"] } },
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <Rating label="Bài học hôm nay thế nào?" labels={["Tệ", "Tạm", "Được", "Tốt", "Tuyệt"]} />
      <Rating label="Nửa sao" defaultValue={3.5} allowHalf />
      <Rating label="Điểm trung bình của khoá học" value={4.5} allowHalf readOnly size="sm" />
      <Rating label="Lớn" defaultValue={2} size="lg" />
      <Rating label="Không đổi được" defaultValue={3} disabled />
      <Rating label="Cần đánh giá" error="Chọn số sao trước khi gửi" />
    </div>
  ),
};
