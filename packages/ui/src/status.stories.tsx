import type { Meta, StoryObj } from "@storybook/react-vite";
import { BookOpen } from "lucide-react";

import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { Skeleton } from "./skeleton";
import { Spinner } from "./spinner";

const meta = {
  title: "Feedback/Status",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Spinners: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-accent">
      <Spinner size="sm" />
      <Spinner />
      <span className="inline-flex items-center gap-2 text-small text-ink-soft">
        <Spinner size="sm" label={null} /> Đang tải bài học…
      </span>
    </div>
  ),
};

export const Skeletons: Story = {
  render: () => (
    <div role="status" aria-busy="true" aria-label="Đang tải danh sách" className="flex max-w-app flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton shape="circle" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="w-3/5" />
            <Skeleton className="w-2/5 text-small" />
          </div>
        </div>
      ))}
      <Skeleton shape="block" />
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <div className="grid max-w-page gap-6 sm:grid-cols-2">
      <EmptyState
        icon={<BookOpen />}
        title="Chưa có lớp nào"
        body="Tạo lớp đầu tiên rồi gửi mã lớp cho học sinh."
        action={<Button size="sm">Tạo lớp</Button>}
      />
      <EmptyState
        tone="danger"
        title="Không tải được danh sách"
        body="Kiểm tra kết nối mạng rồi thử lại."
        action={
          <Button size="sm" variant="secondary">
            Thử lại
          </Button>
        }
      />
    </div>
  ),
};
