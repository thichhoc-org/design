import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";

import { Button } from "./button";
import { PageHeader } from "./page-header";

const meta = {
  title: "Layout/PageHeader",
  component: PageHeader,
  args: { title: "Lớp 9A" },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {
  args: {
    title: "Lớp 9A · Toán",
    description: "32 học sinh · năm học 2026–2027",
    back: { href: "#", label: "Lớp học" },
    actions: (
      <>
        <Button variant="secondary">Xuất bảng điểm</Button>
        <Button leading={<Plus />}>Thêm học sinh</Button>
      </>
    ),
  },
};

/** The breadcrumb slot takes any trail (the Breadcrumb component lands with Navigation). */
export const WithBreadcrumb: Story = {
  args: {
    title: "Chính sách bảo mật",
    description: "Cập nhật ngày 21/11/2026.",
    breadcrumb: (
      <nav aria-label="Vị trí" className="text-small text-ink-faint">
        Trang chủ / Pháp lý
      </nav>
    ),
  },
};

export const TitleOnly: Story = {};
