import type { Meta, StoryObj } from "@storybook/react-vite";
import { BookOpen } from "lucide-react";
import { useState } from "react";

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

/** (#35) Whole loading layouts. */
export const SkeletonPresets: Story = {
  render: () => (
    <div className="grid max-w-page gap-6 md:grid-cols-3">
      <Skeleton preset="avatar" label="Đang tải hồ sơ" />
      <Skeleton preset="card" label="Đang tải khoá học" />
      <Skeleton preset="table" rows={4} columns={3} label="Đang tải bảng điểm" />
    </div>
  ),
};

/** (#35) Overlay a container while it loads; the delay keeps a fast load from flashing. */
function OverlayDemo() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex max-w-app flex-col gap-3">
      <Spinner spinning={busy} delay={320} className="rounded-lg">
        <div className="rounded-lg border border-rule bg-paper-card p-4">
          <p className="text-title text-ink">Lớp 9A</p>
          <p className="text-small text-ink-soft">32 học sinh · 12 bài tập</p>
        </div>
      </Spinner>
      <Button
        variant="secondary"
        onClick={() => {
          setBusy(true);
          setTimeout(() => setBusy(false), 2000);
        }}
      >
        Tải lại
      </Button>
    </div>
  );
}

export const SpinnerOverlay: Story = { render: () => <OverlayDemo /> };

// EmptyState illustrations (#34)
export const EmptyIllustrations: Story = {
  render: () => (
    <div className="grid gap-4 sm:grid-cols-2">
      <EmptyState illustration="empty" title="Chưa có lớp nào" body="Tạo lớp đầu tiên rồi mời học sinh vào." action={<Button size="sm">Tạo lớp</Button>} />
      <EmptyState illustration="search" title="Không tìm thấy bài học" body="Thử từ khoá khác, hoặc bỏ bớt bộ lọc." />
      <EmptyState illustration="inbox" title="Chưa có thông báo" body="Thông báo mới của lớp sẽ hiện ở đây." />
      <EmptyState illustration="offline" title="Mất kết nối" body="Kiểm tra mạng rồi thử lại." action={<Button size="sm" variant="secondary">Thử lại</Button>} />
    </div>
  ),
};
