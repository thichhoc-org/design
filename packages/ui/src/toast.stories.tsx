import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { toast } from "./toast";

const meta = {
  title: "Feedback/Toast",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The ToastProvider is mounted by the Storybook decorator, as an app mounts it in its layout. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={() => toast("Đã sao chép liên kết lớp học")}>
        Trung tính
      </Button>
      <Button variant="secondary" onClick={() => toast({ message: "Đã lưu bài làm", tone: "success" })}>
        Thành công
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast({ message: "Không gửi được bài, kiểm tra kết nối mạng", tone: "danger" })}
      >
        Lỗi
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({ message: "Đã xoá bài nộp", action: { label: "Hoàn tác", onClick: () => toast("Đã khôi phục") } })
        }
      >
        Có hành động
      </Button>
    </div>
  ),
};
