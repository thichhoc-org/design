import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { useDialog } from "./app-provider";
import { Dialog, DialogClose } from "./dialog";
import { toast } from "./toast";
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

/** (#35) The helpers of useDialog(), with an async confirm. */
function Helpers() {
  const dialog = useDialog();
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="danger"
        onClick={async () => {
          const ok = await dialog.confirm({
            title: "Xoá lớp 7A?",
            body: "32 học sinh sẽ không vào lớp được nữa.",
            confirmLabel: "Xoá lớp",
            danger: true,
            onConfirm: () => new Promise((r) => setTimeout(r, 1500)),
          });
          if (ok) toast({ message: "Đã xoá lớp", tone: "success" });
        }}
      >
        Xác nhận (chờ)
      </Button>
      <Button variant="secondary" onClick={() => dialog.info({ title: "Lớp đang chờ duyệt", body: "Quản trị viên sẽ duyệt trong ngày." })}>
        Thông tin
      </Button>
      <Button variant="secondary" onClick={() => dialog.success({ title: "Đã nộp bài", body: "Thầy cô sẽ chấm trong 2 ngày." })}>
        Thành công
      </Button>
      <Button variant="secondary" onClick={() => dialog.warning({ title: "Bài nộp muộn", body: "Hạn nộp đã qua 2 giờ." })}>
        Cảnh báo
      </Button>
      <Button variant="secondary" onClick={() => dialog.error({ title: "Không nộp được bài", body: "Kiểm tra kết nối mạng rồi thử lại." })}>
        Lỗi
      </Button>
    </div>
  );
}

export const HelperDialogs: Story = { render: () => <Helpers /> };

/** (#35) Wider, and full screen below sm. */
export const SizeAndFullScreen: Story = {
  args: {
    trigger: <Button>Soạn thông báo</Button>,
    title: "Soạn thông báo cho lớp",
    size: "md",
    fullScreenOnPhone: true,
    children: (
      <div className="flex flex-col gap-4">
        <TextField label="Tiêu đề" />
        <TextField label="Nội dung" multiline rows={6} />
      </div>
    ),
    actions: (
      <>
        <DialogClose render={<Button variant="secondary">Huỷ</Button>} />
        <Button>Gửi</Button>
      </>
    ),
  },
};
