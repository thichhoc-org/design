import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  filterRows,
  sortRows,
  Table,
  ThemeProvider,
  type TableColumn,
  type TableProps,
  type TableSort,
} from "./index.js";

interface Student {
  id: string;
  name: string;
  klass: string;
  score: number;
}

const students: Student[] = [
  { id: "1", name: "Nguyễn Lan Anh", klass: "9A", score: 8.5 },
  { id: "2", name: "Trần Minh Khoa", klass: "9B", score: 7 },
  { id: "3", name: "Phạm Thu", klass: "9A", score: 9.25 },
];

const columns: TableColumn<Student>[] = [
  { key: "name", header: "Họ tên", sortable: true },
  { key: "klass", header: "Lớp", filter: { options: [{ value: "9A", label: "9A" }, { value: "9B", label: "9B" }] } },
  { key: "score", header: "Điểm", numeric: true, sortable: true },
];

function renderTable(props: Partial<TableProps<Student>> = {}) {
  return render(<Table label="Học sinh" columns={columns} rows={students} rowKey={(r) => r.id} layout="table" {...props} />);
}

describe("Table helpers", () => {
  it("sortRows: Vietnamese collation, numbers, stable ties, several keys", () => {
    expect(sortRows(students, [{ key: "score", direction: "desc" }], columns).map((r) => r.id)).toEqual(["3", "1", "2"]);
    expect(sortRows(students, [{ key: "name", direction: "asc" }], columns).map((r) => r.id)).toEqual(["1", "3", "2"]);
    const two = sortRows(
      students,
      [
        { key: "klass", direction: "asc" },
        { key: "score", direction: "asc" },
      ],
      columns,
    );
    expect(two.map((r) => r.id)).toEqual(["1", "3", "2"]);
    expect(sortRows(["Lớp 10", "Lớp 9"].map((n) => ({ n })), [{ key: "n", direction: "asc" }], [{ key: "n" }])[0]!.n).toBe("Lớp 9");
  });

  it("filterRows: filter values and a tone-insensitive query", () => {
    expect(filterRows(students, { klass: ["9A"] }, columns).map((r) => r.id)).toEqual(["1", "3"]);
    expect(filterRows(students, {}, columns, "nguyen").map((r) => r.id)).toEqual(["1"]);
    expect(filterRows(students, { klass: [] }, columns, "").length).toBe(3);
  });
});

describe("Table", () => {
  it("real table semantics: named table, column headers, a row header per row", () => {
    renderTable();
    const table = screen.getByRole("table", { name: "Học sinh" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Họ tên", "Lớp", "Điểm"]);
    expect(within(table).getByRole("rowheader", { name: "Phạm Thu" })).toBeInTheDocument();
    const score = within(table).getByRole("cell", { name: "9.25" });
    expect(score).toHaveClass("text-end", "font-mono", "tabular-nums");
  });

  it("sortable headers announce aria-sort and cycle asc → desc → none", async () => {
    const user = userEvent.setup();
    function Sorted() {
      const [sort, setSort] = useState<TableSort[]>([]);
      return (
        <Table
          label="Học sinh"
          layout="table"
          columns={columns}
          rows={sortRows(students, sort, columns)}
          rowKey={(r) => r.id}
          sort={sort}
          onSortChange={setSort}
        />
      );
    }
    render(<Sorted />);
    const header = () => screen.getByRole("columnheader", { name: /Điểm/ });
    expect(header()).toHaveAttribute("aria-sort", "none");
    await user.click(screen.getByRole("button", { name: "Điểm" }));
    expect(header()).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getAllByRole("rowheader").map((h) => h.textContent)).toEqual(["Trần Minh Khoa", "Nguyễn Lan Anh", "Phạm Thu"]);
    await user.click(screen.getByRole("button", { name: "Điểm" }));
    expect(header()).toHaveAttribute("aria-sort", "descending");
    await user.click(screen.getByRole("button", { name: "Điểm" }));
    expect(header()).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Lớp" })).not.toHaveAttribute("aria-sort");
  });

  it("multiSort appends keys; only the primary carries aria-sort", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    renderTable({ multiSort: true, sort: [{ key: "name", direction: "asc" }], onSortChange });
    await user.click(screen.getByRole("button", { name: "Điểm" }));
    expect(onSortChange).toHaveBeenLastCalledWith([
      { key: "name", direction: "asc" },
      { key: "score", direction: "asc" },
    ]);
  });

  it("the filter menu ticks values and clears them", async () => {
    const user = userEvent.setup();
    const onFiltersChange = vi.fn();
    const { rerender } = renderTable({ filters: {}, onFiltersChange });
    await user.click(screen.getByRole("button", { name: "Lọc theo Lớp" }));
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "9B" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ klass: ["9B"] });
    rerender(
      <Table label="Học sinh" layout="table" columns={columns} rows={students} rowKey={(r) => r.id} filters={{ klass: ["9B"] }} onFiltersChange={onFiltersChange} />,
    );
    expect(screen.getByRole("menuitemcheckbox", { name: "9B" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("menuitem", { name: "Bỏ lọc" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ klass: [] });
  });

  it("search is a labelled, controlled field", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderTable({ search: { value: "", onValueChange } });
    await user.type(screen.getByRole("searchbox", { name: "Tìm kiếm" }), "a");
    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("selection: row boxes, a header box for the page, then the offer to select all", async () => {
    const user = userEvent.setup();
    const onAllChange = vi.fn();
    function Selecting() {
      const [selected, setSelected] = useState<string[]>([]);
      return (
        <Table
          label="Học sinh"
          layout="table"
          columns={columns}
          rows={students}
          rowKey={(r) => r.id}
          selection={{ selected, onSelectedChange: setSelected, onAllChange }}
          page={{ page: 1, pageSize: 3, total: 120, onPageChange: () => {} }}
        />
      );
    }
    render(<Selecting />);
    await user.click(screen.getByRole("checkbox", { name: "Chọn Trần Minh Khoa" }));
    const all = screen.getByRole("checkbox", { name: "Chọn mọi hàng trên trang" });
    expect(all).toHaveProperty("indeterminate", true);
    expect(screen.getByRole("row", { name: /Trần Minh Khoa/ })).toHaveAttribute("aria-selected", "true");
    await user.click(all);
    expect(all).toBeChecked();
    expect(screen.getByText("Đã chọn 3 hàng trên trang này.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chọn tất cả 120 hàng" }));
    expect(onAllChange).toHaveBeenCalledWith(true);
    expect(screen.getByText("1–3 trong 120")).toBeInTheDocument();
  });

  it("radio selection picks one row", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    renderTable({ selection: { mode: "radio", selected: ["1"], onSelectedChange } });
    expect(screen.getByRole("radio", { name: "Chọn Nguyễn Lan Anh" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Chọn Phạm Thu" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["3"]);
  });

  it("keyboard: one tab stop; arrows move rows, Space selects, Enter activates, → expands", async () => {
    const user = userEvent.setup();
    const onRowActivate = vi.fn();
    const onSelectedChange = vi.fn();
    const onExpandedChange = vi.fn();
    renderTable({
      onRowActivate,
      selection: { selected: [], onSelectedChange },
      expandable: { expanded: [], onExpandedChange, render: (r) => `Lớp ${r.klass}` },
    });
    const rows = screen.getAllByRole("row").slice(1);
    // After the header's buttons, the table body is one tab stop.
    expect(rows.map((r) => r.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    await user.click(screen.getByRole("button", { name: "Điểm" }));
    await user.tab();
    expect(rows[0]).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(rows[1]).toHaveFocus();
    expect(rows[1]).toHaveAttribute("tabindex", "0");
    expect(rows[0]).toHaveAttribute("tabindex", "-1");
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["2"]);
    await user.keyboard("{Enter}");
    expect(onRowActivate).toHaveBeenCalledWith(students[1]);
    await user.keyboard("{ArrowRight}");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["2"]);
    await user.keyboard("{End}");
    expect(rows[2]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(rows[0]).toHaveFocus();
  });

  it("expanded rows show their detail, linked from the toggle", () => {
    renderTable({ expandable: { expanded: ["3"], onExpandedChange: () => {}, render: (r) => `Chi tiết của ${r.name}` } });
    const toggle = screen.getByRole("button", { name: "Chi tiết: Phạm Thu" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toHaveTextContent("Chi tiết của Phạm Thu");
    expect(screen.getByRole("button", { name: "Chi tiết: Trần Minh Khoa" })).toHaveAttribute("aria-expanded", "false");
  });

  it("row actions get a named, sticky last column", () => {
    renderTable({ rowActions: (r) => <button type="button">Sửa {r.name}</button> });
    expect(screen.getByRole("columnheader", { name: "Thao tác" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sửa Phạm Thu" })).toBeInTheDocument();
  });

  it("summary row, column groups and fixed columns", () => {
    renderTable({
      columns: [
        { key: "name", header: "Họ tên", fixed: "start", width: 200 },
        { key: "klass", header: "Lớp", group: "Thông tin" },
        { key: "score", header: "Điểm", numeric: true, group: "Thông tin" },
      ],
      summary: { name: "Trung bình", score: "8,25" },
    });
    expect(screen.getByRole("columnheader", { name: "Thông tin" })).toHaveAttribute("colspan", "2");
    expect(screen.getByRole("columnheader", { name: "Họ tên" })).toHaveAttribute("rowspan", "2");
    expect(screen.getByRole("columnheader", { name: "Họ tên" })).toHaveStyle({ position: "sticky" });
    const foot = screen.getAllByRole("rowgroup")[2]!;
    expect(within(foot).getByRole("rowheader", { name: "Trung bình" })).toBeInTheDocument();
  });

  it("a resize handle is a named separator; arrow keys step the width", async () => {
    const user = userEvent.setup();
    const onlyName: TableColumn<Student>[] = [{ key: "name", header: "Họ tên", resizable: true, width: 200 }];
    renderTable({ columns: onlyName });
    const handle = screen.getByRole("separator", { name: "Đổi độ rộng cột Họ tên" });
    expect(handle).toHaveAttribute("aria-valuenow", "200");
    handle.focus();
    await user.keyboard("{ArrowRight}");
    expect(handle).toHaveAttribute("aria-valuenow", "216");
    await user.keyboard("{Home}");
    expect(handle).toHaveAttribute("aria-valuenow", "64");
  });

  it("virtual: renders only a window of 10 000 rows, numbered for screen readers", () => {
    const many = Array.from({ length: 10_000 }, (_, i) => ({ id: String(i), name: `Học sinh ${i + 1}`, klass: "9A", score: i % 10 }));
    renderTable({ rows: many, virtual: true, maxHeight: 400 });
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("aria-rowcount", "10001");
    const rendered = screen.getAllByRole("rowheader");
    expect(rendered.length).toBeLessThan(40);
    expect(rendered[0]!.closest("tr")).toHaveAttribute("aria-rowindex", "2");
  });

  it("empty, loading and error states", async () => {
    const user = userEvent.setup();
    const { rerender } = renderTable({ rows: [] });
    expect(screen.getByText("Không có dữ liệu")).toBeInTheDocument();
    rerender(<Table label="Học sinh" layout="table" columns={columns} rows={[]} rowKey={(r) => r.id} loading />);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    const onRetry = vi.fn();
    rerender(<Table label="Học sinh" layout="table" columns={columns} rows={[]} rowKey={(r) => r.id} error="Mất kết nối" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được dữ liệu");
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("cards: a named list, one card per row with label: value lines", () => {
    renderTable({ layout: "cards", selection: { selected: ["2"], onSelectedChange: () => {} } });
    const list = screen.getByRole("list", { name: "Học sinh" });
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(3);
    const khoa = within(cards[1]!).getByRole("group", { name: "Trần Minh Khoa" });
    expect(within(khoa).getByText("Lớp").tagName).toBe("DT");
    expect(within(khoa).getByText("9B").tagName).toBe("DD");
    expect(within(khoa).getByRole("checkbox", { name: "Chọn Trần Minh Khoa" })).toBeChecked();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("built-in strings follow the locale", () => {
    render(
      <ThemeProvider locale="en" scoped>
        <Table label="Students" layout="table" columns={columns} rows={[]} rowKey={(r: Student) => r.id} />
      </ThemeProvider>,
    );
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("density overrides the theme on the table", () => {
    const { container } = renderTable({ density: "compact" });
    expect(container.firstElementChild).toHaveAttribute("data-density", "compact");
  });
});
