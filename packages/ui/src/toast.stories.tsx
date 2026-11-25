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

/** (#35) One toast from loading to its result. */
export const LoadingToResult: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        onClick={() =>
          void toast
            .promise(new Promise((r) => setTimeout(r, 1500)), {
              loading: "Đang lưu bài làm…",
              success: "Đã lưu bài làm",
              error: "Không lưu được",
            })
            .catch(() => {})
        }
      >
        Lưu (thành công)
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          void toast
            .promise(new Promise((_, no) => setTimeout(no, 1500)), {
              loading: "Đang gửi bài…",
              success: "Đã gửi",
              error: "Không gửi được, kiểm tra kết nối mạng",
            })
            .catch(() => {})
        }
      >
        Gửi (lỗi)
      </Button>
    </div>
  ),
};
