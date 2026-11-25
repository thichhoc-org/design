import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "./badge";
import { Button } from "./button";
import { IconButton } from "./icon-button";
import { Table, type TableColumn, type TablePage } from "./table";
import { filterRows, sortRows, type TableSort } from "./table-utils";

interface Student {
  id: string;
  name: string;
  klass: string;
  math: number;
  literature: number;
  fee: number;
  status: "paid" | "due";
}

const surnames = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi"];
const given = ["Lan Anh", "Minh Khoa", "Thu Hà", "Đức Huy", "Ngọc Ánh", "Quốc Bảo", "Hải Yến", "Tuấn Kiệt", "Mai Chi"];

function makeStudents(n: number): Student[] {
  return Array.from({ length: n }, (_, i) => ({
    id: String(i + 1),
    name: `${surnames[i % surnames.length]} ${given[(i * 7) % given.length]}`,
    klass: `9${"ABCD"[i % 4]}`,
    math: Math.round((((i * 37) % 51) / 10 + 5) * 4) / 4,
    literature: ((i * 53) % 41) / 10 + 5.5,
    fee: 1_200_000 + ((i * 131) % 7) * 150_000,
    status: i % 3 === 0 ? "due" : "paid",
  }));
}

const money = new Intl.NumberFormat("vi-VN");
const columns: TableColumn<Student>[] = [
  { key: "name", header: "Họ tên", sortable: true, fixed: "start", width: 200 },
  {
    key: "klass",
    header: "Lớp",
    width: 96,
    filter: { options: ["9A", "9B", "9C", "9D"].map((v) => ({ value: v, label: `Lớp ${v}` })) },
  },
  { key: "math", header: "Toán", group: "Điểm", numeric: true, sortable: true, width: 96 },
  { key: "literature", header: "Văn", group: "Điểm", numeric: true, sortable: true, width: 96, cell: (r) => r.literature.toFixed(1) },
  { key: "fee", header: "Học phí (₫)", numeric: true, sortable: true, width: 144, resizable: true, cell: (r) => money.format(r.fee) },
  {
    key: "status",
    header: "Trạng thái",
    width: 144,
    filter: { multiple: false, options: [{ value: "paid", label: "Đã đóng" }, { value: "due", label: "Chưa đóng" }] },
    cell: (r) => (r.status === "paid" ? <Badge tone="success">Đã đóng</Badge> : <Badge tone="warning">Chưa đóng</Badge>),
  },
];

const meta = {
  title: "Data display/Table",
  component: Table,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

const all = makeStudents(132);

/** Everything wired the way an app does it: the rows are sorted, filtered and paged by the app, not the table. */
function Gradebook({ layout }: { layout?: "auto" | "table" | "cards" }) {
  const [sort, setSort] = useState<TableSort[]>([]);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [everything, setEverything] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const pageSize = 10;
  const matching = useMemo(() => sortRows(filterRows(all, filters, columns, query), sort, columns), [filters, query, sort]);
  const rows = matching.slice((page - 1) * pageSize, page * pageSize);
  const paging: TablePage = { page, pageSize, total: matching.length, onPageChange: setPage };
  const last = Math.max(1, Math.ceil(matching.length / pageSize));
  return (
    <Table
      label="Bảng điểm lớp 9"
      layout={layout}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      sort={sort}
      onSortChange={setSort}
      filters={filters}
      onFiltersChange={(f) => {
        setFilters(f);
        setPage(1);
      }}
      search={{ value: query, onValueChange: (v) => (setQuery(v), setPage(1)), label: "Tìm học sinh", placeholder: "Tên học sinh" }}
      toolbar={<Button variant="secondary">Xuất CSV</Button>}
      selection={{ selected, onSelectedChange: setSelected, all: everything, onAllChange: setEverything }}
      expandable={{
        expanded,
        onExpandedChange: setExpanded,
        render: (r) => `${r.name} — lớp ${r.klass}. Ghi chú của giáo viên chủ nhiệm.`,
      }}
      rowActions={(r) => (
        <>
          <IconButton size="sm" icon={<Pencil />} label={`Sửa ${r.name}`} />
          <IconButton size="sm" icon={<Trash2 />} label={`Xoá ${r.name}`} />
        </>
      )}
      summary={{
        name: "Trung bình trang",
        math: rows.length ? (rows.reduce((s, r) => s + r.math, 0) / rows.length).toFixed(2) : "",
        literature: rows.length ? (rows.reduce((s, r) => s + r.literature, 0) / rows.length).toFixed(2) : "",
      }}
      page={paging}
      // Placeholder pager until Pagination (#30) lands: the table only gives it a slot and the page API.
      pagination={(p) => (
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={p.page <= 1} onClick={() => p.onPageChange(p.page - 1)}>
            Trang trước
          </Button>
          <Button variant="secondary" size="sm" disabled={p.page >= last} onClick={() => p.onPageChange(p.page + 1)}>
            Trang sau
          </Button>
        </div>
      )}
      maxHeight={520}
    />
  );
}

export const Playground: Story = {
  args: { label: "", columns: [], rows: [], rowKey: () => "" },
  render: () => <Gradebook />,
};

/** Phones get cards by default (`layout="auto"` below `sm`); this forces them on any width. */
export const Cards: Story = {
  args: Playground.args,
  render: () => (
    <div className="max-w-app">
      <Gradebook layout="cards" />
    </div>
  ),
};

const many = makeStudents(10_000);

/** 10 000 rows, only the ones in view are in the DOM. Arrow keys, Home and End still reach every row. */
export const Virtual: Story = {
  args: Playground.args,
  render: function Render() {
    const [sort, setSort] = useState<TableSort[]>([{ key: "name", direction: "asc" }]);
    const rows = useMemo(() => sortRows(many, sort, columns), [sort]);
    return (
      <Table
        label="10 000 học sinh"
        columns={columns.map((c) => ({ ...c, filter: undefined }))}
        rows={rows}
        rowKey={(r) => r.id}
        sort={sort}
        onSortChange={setSort}
        multiSort
        virtual
        maxHeight={480}
        onRowActivate={() => {}}
      />
    );
  },
};

export const States: Story = {
  args: Playground.args,
  render: () => (
    <div className="flex flex-col gap-8">
      <Table label="Đang tải" columns={columns} rows={[]} rowKey={(r) => r.id} loading layout="table" />
      <Table label="Trống" columns={columns} rows={[]} rowKey={(r) => r.id} layout="table" />
      <Table
        label="Lỗi"
        columns={columns}
        rows={[]}
        rowKey={(r) => r.id}
        error="Kiểm tra kết nối mạng rồi thử lại."
        onRetry={() => {}}
        layout="table"
      />
    </div>
  ),
};

export const Compact: Story = {
  args: Playground.args,
  render: () => (
    <Table
      label="Bảng điểm (gọn)"
      density="compact"
      layout="table"
      columns={columns}
      rows={all.slice(0, 8)}
      rowKey={(r) => r.id}
      selection={{ mode: "radio", selected: ["2"], onSelectedChange: () => {} }}
    />
  ),
};
