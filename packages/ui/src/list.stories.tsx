import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Avatar } from "./avatar";
import { Card } from "./card";
import { List } from "./list";
import { ListRow } from "./list-row";
import { Pagination } from "./pagination";
import { Tag } from "./tag";

interface Lesson {
  id: number;
  title: string;
  teacher: string;
  minutes: number;
}

const lessons: Lesson[] = Array.from({ length: 42 }, (_, i) => ({
  id: i + 1,
  title: `Bài ${i + 1} · ${["Phân số", "Số thập phân", "Tỉ số", "Hình học", "Đo lường"][i % 5]}`,
  teacher: ["Nguyễn Lan Anh", "Trần Minh Đức", "Lê Thu Hà"][i % 3]!,
  minutes: 8 + ((i * 7) % 20),
}));

const meta = {
  title: "Display/List",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const row = (l: Lesson) => (
  <ListRow
    leading={<Avatar name={l.teacher} size="sm" decorative />}
    title={l.title}
    subtitle={l.teacher}
    description="Ôn lại lý thuyết, rồi làm 10 câu luyện tập có lời giải."
    meta={
      <>
        <Tag>{l.minutes} phút</Tag>
        {l.id % 4 === 1 && <Tag tone="accent">Mới</Tag>}
      </>
    }
    chevron
    href={`#bai-${l.id}`}
  />
);

export const WithPagination: Story = {
  render: function Render() {
    const [page, setPage] = useState(1);
    const size = 5;
    return (
      <List
        label="Bài học"
        header="Toán lớp 6 · Chương 1"
        footer={`${lessons.length} bài`}
        items={lessons.slice((page - 1) * size, page * size)}
        itemKey={(l) => l.id}
        renderItem={row}
        pagination={<Pagination page={page} pageSize={size} total={lessons.length} onPageChange={setPage} />}
      />
    );
  },
};

export const LoadMore: Story = {
  render: function Render() {
    const [count, setCount] = useState(4);
    const [busy, setBusy] = useState(false);
    return (
      <List
        label="Bài học"
        items={lessons.slice(0, count)}
        itemKey={(l) => l.id}
        renderItem={row}
        loadingMore={busy}
        hasMore={count < 12}
        onLoadMore={() => {
          setBusy(true);
          setTimeout(() => {
            setCount(count + 4);
            setBusy(false);
          }, 800);
        }}
      />
    );
  },
};

export const Grid: Story = {
  render: () => (
    <List
      label="Khoá học"
      header="Khoá học nổi bật"
      grid={{ columns: { base: 1, sm: 2, lg: 3 } }}
      items={lessons.slice(0, 6)}
      itemKey={(l) => l.id}
      renderItem={(l) => (
        <Card title={l.title} href={`#bai-${l.id}`}>
          {l.teacher} · {l.minutes} phút
        </Card>
      )}
    />
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <List label="Đang tải" items={[]} loading renderItem={row} />
      <List label="Trống" items={[]} renderItem={row} />
      <List label="Không viền" bordered={false} items={lessons.slice(0, 3)} renderItem={(l) => <ListRow title={l.title} subtitle={l.teacher} />} />
    </div>
  ),
};
