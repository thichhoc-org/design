import type { Meta, StoryObj } from "@storybook/react-vite";

import { Avatar, AvatarGroup } from "./avatar";

const meta = {
  title: "Display/Avatar",
  component: Avatar,
  args: { name: "Nguyễn Lan Anh", size: "md" },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md", "lg"] } },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SizesAndTones: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name="Nguyễn Lan Anh" size="sm" />
        <Avatar name="Nguyễn Lan Anh" size="md" />
        <Avatar name="Nguyễn Lan Anh" size="lg" />
      </div>
      <div className="flex items-center gap-3">
        <Avatar name="Trần Đức Trí" />
        <Avatar name="Phạm Minh Châu" />
        <Avatar name="Lê Hoàng" />
        <Avatar name="Võ Thị Ánh Tuyết" />
        <Avatar name="Hùng" />
        {/* The photo fails to load: initials stay. */}
        <Avatar name="Đặng Quốc Bảo" src="/anh-khong-ton-tai.jpg" />
      </div>
    </div>
  ),
};

// AvatarGroup (#34)
const people = ["Nguyễn Lan Anh", "Trần Minh Đức", "Lê Thu Hà", "Phạm Quốc Bảo", "Võ Mai", "Đặng Khoa", "Huỳnh Ngọc Trâm", "Bùi An"].map(
  (name) => ({ name }),
);

export const Group: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AvatarGroup items={people} size="sm" label="Thành viên lớp 6A" />
      <AvatarGroup items={people} max={3} label="Thành viên lớp 6A" />
      <AvatarGroup items={people.slice(0, 4)} size="lg" label="Giáo viên" />
    </div>
  ),
};
