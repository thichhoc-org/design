import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Cascader, Select, Transfer } from "./index.js";
import { vnDivisionsSample } from "./vn-divisions.sample.js";

const subjects = [
  { value: "toan", label: "Toán", group: "Tự nhiên" },
  { value: "ly", label: "Vật lý", group: "Tự nhiên" },
  { value: "van", label: "Ngữ văn", group: "Xã hội" },
  { value: "su", label: "Lịch sử", group: "Xã hội", disabled: true },
];

describe("Select extensions", () => {
  it("a plain Select stays the Base UI select (a button combobox, no text input)", () => {
    render(<Select label="Khối lớp" options={[{ value: "6", label: "Lớp 6" }]} />);
    const trigger = screen.getByRole("combobox", { name: "Khối lớp" });
    expect(trigger.tagName).toBe("BUTTON");
  });

  it("plain Select lists groups under headings and clears to null", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select label="Môn" options={subjects} defaultValue="toan" clearable onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox", { name: "Môn" }));
    const listbox = await screen.findByRole("listbox");
    expect(within(listbox).getByText("Tự nhiên")).toBeInTheDocument();
    expect(within(listbox).getByText("Xã hội")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Xoá nội dung" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("multiple: picks several, shows chips, removes one with its ×", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    function Controlled() {
      const [v, setV] = useState<string[]>(["van"]);
      return (
        <Select
          label="Môn"
          multiple
          options={subjects}
          value={v}
          onValueChange={(next) => {
            setV(next);
            onValueChange(next);
          }}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole("combobox", { name: "Môn" });
    expect(input.tagName).toBe("INPUT");
    await user.click(input);
    const listbox = await screen.findByRole("listbox");
    await user.click(within(listbox).getByRole("option", { name: "Toán" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["van", "toan"]);
    expect(screen.getByRole("listbox")).toBeInTheDocument(); // stays open while picking
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Bỏ Ngữ văn" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["toan"]);
  });

  it("search is accent-insensitive and marks the match", async () => {
    const user = userEvent.setup();
    render(<Select label="Môn" searchable options={subjects} />);
    await user.type(screen.getByRole("combobox", { name: "Môn" }), "van");
    const listbox = await screen.findByRole("listbox");
    expect(within(listbox).getAllByRole("option").map((o) => o.textContent)).toEqual(["Ngữ văn"]);
    expect(within(listbox).getByText("văn").tagName).toBe("MARK");
  });

  it("tags mode adds what was typed as a free value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select label="Nhãn" multiple creatable options={[{ value: "kho", label: "Khó" }]} onValueChange={onValueChange} />);
    await user.type(screen.getByRole("combobox", { name: "Nhãn" }), "Ôn thi");
    const listbox = await screen.findByRole("listbox");
    await user.click(within(listbox).getByRole("option", { name: "Thêm “Ôn thi”" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["Ôn thi"]);
    expect(screen.getByRole("button", { name: "Bỏ Ôn thi" })).toBeInTheDocument();
  });

  it("creatable single uses onCreate's value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select label="Lớp" creatable options={[{ value: "6a", label: "6A" }]} onCreate={(l) => l.toLowerCase()} onValueChange={onValueChange} />,
    );
    await user.type(screen.getByRole("combobox", { name: "Lớp" }), "6B");
    await user.click(await screen.findByRole("option", { name: "Thêm “6B”" }));
    expect(onValueChange).toHaveBeenLastCalledWith("6b");
  });

  it("async: onSearch gets the text, options show as given", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { rerender } = render(<Select label="Trường" options={[]} onSearch={onSearch} loading />);
    await user.type(screen.getByRole("combobox", { name: "Trường" }), "le");
    expect(onSearch).toHaveBeenLastCalledWith("le");
    expect(await screen.findByText("Đang tải")).toBeInTheDocument();
    rerender(<Select label="Trường" options={[{ value: "1", label: "THCS Lê Lợi" }, { value: "2", label: "Nguyễn Du" }]} onSearch={onSearch} />);
    const listbox = await screen.findByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(2);
  });

  it("a long list renders only a window of rows", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10_000 }, (_, i) => ({ value: String(i), label: `Học sinh ${i + 1}` }));
    render(<Select label="Học sinh" options={many} />);
    await user.click(screen.getByRole("combobox", { name: "Học sinh" }));
    const listbox = await screen.findByRole("listbox");
    const rows = within(listbox).getAllByRole("option");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(50);
    expect(rows[0]).toHaveAttribute("aria-setsize", "10000");
  });

  it("maxTags collapses chips into +n", () => {
    render(<Select label="Môn" multiple maxTags={1} options={subjects} defaultValue={["toan", "ly", "van"]} />);
    expect(screen.getByLabelText("Đã chọn 3")).toHaveTextContent("+2");
  });
});

describe("Cascader", () => {
  it("opens columns, → moves into a branch, ← back, Enter picks a leaf", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Cascader label="Địa chỉ" options={vnDivisionsSample} onValueChange={onValueChange} />);
    const field = screen.getByRole("combobox", { name: "Địa chỉ" });
    await user.click(field);
    const first = await screen.findByRole("listbox", { name: "Địa chỉ" });
    expect(within(first).getAllByRole("option")).toHaveLength(34);
    await user.click(within(first).getByRole("option", { name: "Hà Nội" }));
    const second = await screen.findByRole("listbox", { name: "Hà Nội" });
    expect(within(second).getByRole("option", { name: "Phường Ba Đình" })).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    await user.keyboard("{ArrowRight}");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(
      ["ha-noi", "ha-noi/ba-dinh"],
      expect.arrayContaining([expect.objectContaining({ label: "Hà Nội" })]),
    );
    expect(field).toHaveValue("Hà Nội / Phường Ba Đình");
  });

  it("searches across levels without accents", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Cascader label="Địa chỉ" options={vnDivisionsSample} onValueChange={onValueChange} />);
    await user.type(screen.getByRole("combobox", { name: "Địa chỉ" }), "ba dinh ha noi");
    const results = await screen.findByRole("listbox");
    const option = within(results).getByRole("option", { name: "Hà Nội / Phường Ba Đình" });
    await user.click(option);
    expect(onValueChange).toHaveBeenCalledWith(["ha-noi", "ha-noi/ba-dinh"], expect.any(Array));
  });

  it("loads children on demand, with a spinner meanwhile", async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const onLoadChildren = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    render(<Cascader label="Địa chỉ" options={vnDivisionsSample} onLoadChildren={onLoadChildren} />);
    await user.click(screen.getByRole("combobox", { name: "Địa chỉ" }));
    const huế = await screen.findByRole("option", { name: "Huế" });
    await user.click(huế);
    expect(onLoadChildren).toHaveBeenCalledWith(expect.objectContaining({ value: "hue" }));
    expect(huế).toHaveAttribute("aria-busy", "true");
    await act(async () => resolve());
    await waitFor(() => expect(huế).not.toHaveAttribute("aria-busy"));
  });

  it("changeOnSelect picks a branch", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Cascader label="Địa chỉ" changeOnSelect options={vnDivisionsSample} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox", { name: "Địa chỉ" }));
    await user.click(await screen.findByRole("option", { name: "Đà Nẵng" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["da-nang"], expect.any(Array));
  });
});

describe("Transfer", () => {
  const students = [
    { value: "lan", label: "Nguyễn Lan Anh" },
    { value: "binh", label: "Lê Văn Bình" },
    { value: "minh", label: "Trần Minh" },
    { value: "hoa", label: "Phạm Hoà", disabled: true },
  ];

  it("ticks and moves items across; select all is mixed while some are ticked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Transfer label="Học sinh lớp 6A" options={students} onValueChange={onValueChange} />);
    const source = screen.getByRole("group", { name: "Chưa chọn" });
    await user.click(within(source).getByRole("checkbox", { name: "Nguyễn Lan Anh" }));
    expect(within(source).getByRole("checkbox", { name: "Chọn tất cả" })).toHaveAttribute("aria-checked", "mixed");
    await user.click(screen.getByRole("button", { name: "Chuyển sang “Đã chọn”" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["lan"]);
    const target = screen.getByRole("group", { name: "Đã chọn" });
    expect(within(target).getByRole("checkbox", { name: "Nguyễn Lan Anh" })).toBeInTheDocument();
  });

  it("select all skips disabled items; the move button is off with nothing ticked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Transfer label="Học sinh" options={students} onValueChange={onValueChange} />);
    const move = screen.getByRole("button", { name: "Chuyển sang “Đã chọn”" });
    expect(move).toBeDisabled();
    const source = screen.getByRole("group", { name: "Chưa chọn" });
    await user.click(within(source).getByRole("checkbox", { name: "Chọn tất cả" }));
    await user.click(move);
    expect(onValueChange).toHaveBeenLastCalledWith(["lan", "binh", "minh"]);
  });

  it("search filters a list without accents", async () => {
    const user = userEvent.setup();
    render(<Transfer label="Học sinh" options={students} />);
    const source = screen.getByRole("group", { name: "Chưa chọn" });
    await user.type(within(source).getByRole("searchbox"), "binh");
    expect(within(source).queryByRole("checkbox", { name: "Nguyễn Lan Anh" })).toBeNull();
    expect(within(source).getByRole("checkbox", { name: "Lê Văn Bình" })).toBeInTheDocument();
  });
});
