import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { notification } from "./notification";

const meta = {
  title: "Feedback/Notification",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The host is mounted by AppProvider (the Storybook decorator). Top-end corner from sm, top on phones. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        onClick={() =>
          notification({
            title: "Bài nộp mới",
            body: "Nguyễn Lan Anh vừa nộp bài Hình học chương 3.",
            tone: "info",
            actions: [
              { label: "Để sau", onClick: () => {} },
              { label: "Xem bài", onClick: () => {} },
            ],
          })
        }
      >
        Có hành động
      </Button>
      <Button
        variant="secondary"
        onClick={() => notification({ title: "Đã xuất bảng điểm", body: "Tệp bang-diem-9A.xlsx đã sẵn sàng.", tone: "success" })}
      >
        Thành công
      </Button>
      <Button
        variant="secondary"
        onClick={() => notification({ title: "Gói học sắp hết hạn", body: "Còn 3 ngày.", tone: "warning" })}
      >
        Cảnh báo
      </Button>
      <Button
        variant="secondary"
        onClick={() => notification({ title: "Không đồng bộ được", body: "Kiểm tra kết nối mạng.", tone: "danger" })}
      >
        Lỗi
      </Button>
      <Button variant="ghost" onClick={() => notification.close()}>
        Đóng tất cả
      </Button>
    </div>
  ),
};
