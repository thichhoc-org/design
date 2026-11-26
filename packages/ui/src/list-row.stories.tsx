import type { Meta, StoryObj } from "@storybook/react-vite";
import { Download } from "lucide-react";

import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Card } from "./card";
import { ListRow } from "./list-row";
import { Switch } from "./switch";
import { Tag } from "./tag";

const meta = {
  title: "Display/ListRow",
  component: ListRow,
  args: { title: "Nguyễn Lan Anh", subtitle: "lananh@thichhoc.com" },
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InACard: Story = {
  render: () => (
    <Card padding="md" className="max-w-app overflow-hidden p-0!">
      <div className="divide-y divide-rule">
        <ListRow
          leading={<Avatar name="Nguyễn Lan Anh" decorative />}
          title="Nguyễn Lan Anh"
          subtitle="Lớp 7A · 12 bài đã nộp"
          trailing={<Badge tone="success">Đúng hạn</Badge>}
          chevron
          href="#"
        />
        <ListRow
          leading={<Avatar name="Trần Đức Trí" decorative />}
          title="Trần Đức Trí"
          subtitle="Lớp 7A · 9 bài đã nộp"
          trailing={<Badge tone="warning">Chậm 2 bài</Badge>}
          chevron
          onClick={() => {}}
        />
        {/* A setting row is a Switch itself, so its label and the toggle are one target. */}
        <div className="px-4 py-1">
          <Switch label="Thông báo bài tập mới" description="Gửi khi giáo viên giao bài" defaultChecked />
        </div>
        <ListRow leading={<Download />} title="Xuất bảng điểm" subtitle="Cần quyền giáo viên chủ nhiệm" onClick={() => {}} disabled />
      </div>
    </Card>
  ),
};

// Item meta (#34)
export const WithDescriptionAndMeta: Story = {
  render: () => (
    <Card padding="md" className="max-w-app p-0!">
      <div className="divide-y divide-rule">
        <ListRow
          leading={<Avatar name="Trần Minh Đức" decorative />}
          title="Bài tập 3 · Phân số"
          subtitle="Hạn: 20:00 hôm nay"
          description="Làm câu 1–10 trang 24, trình bày lời giải câu 8."
          meta={
            <>
              <Tag tone="warning">Sắp hết hạn</Tag>
              <span>12 học sinh đã nộp</span>
            </>
          }
          chevron
          href="#bai-tap-3"
        />
        <ListRow title="Bài tập 2 · Số thập phân" subtitle="Đã đóng" description="Đã chấm xong." meta={<Tag tone="success">Hoàn thành</Tag>} />
      </div>
    </Card>
  ),
};
