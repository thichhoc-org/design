import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "./button";
import { ClientOnly, FocusTrap, Portal, VisuallyHidden } from "./utilities";

const meta = {
  title: "Foundations/Utilities",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisuallyHiddenText: Story = {
  render: () => (
    <div className="flex flex-col gap-3 text-body text-ink-soft">
      <p>
        Trước <VisuallyHidden>(chữ chỉ trình đọc màn hình nghe thấy)</VisuallyHidden> sau
      </p>
      <VisuallyHidden focusable>
        <a href="#main" className="rounded-md bg-paper-card p-2 text-accent">
          Bỏ qua, tới nội dung chính
        </a>
      </VisuallyHidden>
      <p className="text-small text-ink-faint">Nhấn Tab để thấy liên kết "Bỏ qua".</p>
    </div>
  ),
};

export const FocusTrapPanel: Story = {
  render: () => {
    const [on, setOn] = useState(false);
    return (
      <div className="flex flex-col items-start gap-3">
        <Button variant="secondary" onClick={() => setOn(true)}>
          Bắt đầu làm bài
        </Button>
        {on && (
          <FocusTrap className="flex gap-2 rounded-lg border border-rule bg-paper-card p-4">
            <Button variant="secondary">Câu trước</Button>
            <Button variant="secondary">Câu sau</Button>
            <Button onClick={() => setOn(false)}>Nộp bài</Button>
          </FocusTrap>
        )}
      </div>
    );
  },
};

export const PortalAndClientOnly: Story = {
  render: () => (
    <div className="h-24 overflow-hidden rounded-lg border border-rule p-3 text-body text-ink-soft">
      Khung này cắt nội dung tràn ra ngoài.
      <Portal>
        <div className="fixed right-4 bottom-4 rounded-lg border border-rule bg-paper-card p-3 text-small text-ink shadow-3">
          Nằm ngoài khung, nhờ Portal.
        </div>
      </Portal>
      <ClientOnly fallback={<p>Đang chờ trình duyệt…</p>}>
        <p>Múi giờ: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
      </ClientOnly>
    </div>
  ),
};
