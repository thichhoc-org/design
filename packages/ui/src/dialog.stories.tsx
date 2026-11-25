import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Dialog, DialogClose } from "./dialog";
import { TextField } from "./text-field";

const meta = {
  title: "Overlays/Dialog",
  component: Dialog,
  args: { title: "Xoá lớp 7A?" },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirm: Story = {
  args: {
    defaultOpen: true,
    trigger: <Button variant="danger">Xoá lớp</Button>,
    title: "Xoá lớp 7A?",
    body: "32 học sinh sẽ không vào lớp được nữa. Bài nộp vẫn được giữ trong 30 ngày.",
    actions: (
      <>
        <DialogClose render={<Button variant="secondary">Huỷ</Button>} />
        <DialogClose render={<Button variant="danger">Xoá lớp</Button>} />
      </>
    ),
  },
};

export const WithForm: Story = {
  args: {
    trigger: <Button>Tạo lớp mới</Button>,
    title: "Tạo lớp mới",
    body: "Học sinh vào lớp bằng mã lớp.",
    children: (
      <div className="flex flex-col gap-4">
        <TextField label="Tên lớp" placeholder="Toán 7A" />
        <TextField label="Mô tả" multiline rows={3} />
      </div>
    ),
    actions: (
      <>
        <DialogClose render={<Button variant="secondary">Huỷ</Button>} />
        <Button>Tạo lớp</Button>
      </>
    ),
  },
};

export const NotDismissible: Story = {
  args: {
    trigger: <Button>Nộp bài</Button>,
    title: "Đang nộp bài…",
    body: "Đừng đóng trang cho đến khi xong.",
    dismissible: false,
    actions: <DialogClose render={<Button variant="secondary">Xong</Button>} />,
  },
};
