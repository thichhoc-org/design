import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  acceptsFile,
  formatFileSize,
  ThemeProvider,
  Tree,
  TreeSelect,
  Upload,
  type TreeItem,
  type UploadFile,
} from "./index.js";

const curriculum: TreeItem[] = [
  {
    value: "toan6",
    label: "Toán 6",
    children: [
      {
        value: "c1",
        label: "Chương 1. Số tự nhiên",
        children: [
          { value: "b1", label: "Bài 1. Tập hợp" },
          { value: "b2", label: "Bài 2. Cách ghi số tự nhiên" },
        ],
      },
      {
        value: "c2",
        label: "Chương 2. Hình học",
        children: [
          { value: "b3", label: "Bài 3. Điểm, đường thẳng" },
          { value: "b4", label: "Bài 4. Đoạn thẳng", disabled: true },
        ],
      },
    ],
  },
  { value: "van6", label: "Ngữ văn 6", isLeaf: false },
];

const item = (name: string) => screen.getByRole("treeitem", { name: new RegExp(name) });

describe("Tree", () => {
  it("is a named tree; arrows move, → opens then enters, ← closes then goes to the parent", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(<Tree label="Chương trình" items={curriculum} onExpandedChange={onExpandedChange} />);
    expect(screen.getByRole("tree", { name: "Chương trình" })).toBeInTheDocument();
    const toan = item("Toán 6");
    expect(toan).toHaveAttribute("tabindex", "0");
    expect(toan).toHaveAttribute("aria-expanded", "false");
    expect(toan).toHaveAttribute("aria-level", "1");
    toan.focus();
    await user.keyboard("{ArrowRight}");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["toan6"]);
    expect(item("Toán 6")).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowRight}");
    expect(item("Chương 1")).toHaveFocus();
    expect(item("Chương 1")).toHaveAttribute("aria-level", "2");
    expect(item("Chương 1")).toHaveAttribute("aria-posinset", "1");
    expect(item("Chương 1")).toHaveAttribute("aria-setsize", "2");
    await user.keyboard("{ArrowDown}");
    expect(item("Chương 2")).toHaveFocus();
    await user.keyboard("{End}");
    expect(item("Ngữ văn 6")).toHaveFocus();
    await user.keyboard("{Home}{ArrowDown}{ArrowLeft}");
    expect(item("Toán 6")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("Toán 6")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: /Chương 1/ })).toBeNull();
  });

  it("selects one row (single) or toggles rows (multiple); disabled rows can't be picked", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const { unmount } = render(
      <Tree label="Bài" items={curriculum} defaultExpanded={["toan6", "c2"]} onSelectedChange={onSelectedChange} />,
    );
    await user.click(item("Chương 2"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["c2"]);
    expect(item("Chương 2")).toHaveAttribute("aria-selected", "true");
    await user.click(item("Bài 4"));
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
    unmount();
    const onMulti = vi.fn();
    render(<Tree label="Bài" items={curriculum} defaultExpanded={["toan6"]} selectionMode="multiple" onSelectedChange={onMulti} />);
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.click(item("Chương 1"));
    item("Chương 1").focus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onMulti).toHaveBeenLastCalledWith(["c1", "c2"]);
    await user.keyboard("{Enter}");
    expect(onMulti).toHaveBeenLastCalledWith(["c1"]);
  });

  it("checkable cascades to enabled descendants and shows mixed on the way up", async () => {
    const user = userEvent.setup();
    function Checked() {
      const [checked, setChecked] = useState<string[]>([]);
      return (
        <>
          <Tree label="Phạm vi" items={curriculum} checkable selectionMode="none" defaultExpanded={["toan6", "c1", "c2"]} checked={checked} onCheckedChange={setChecked} />
          <output>{checked.join(",")}</output>
        </>
      );
    }
    render(<Checked />);
    item("Bài 1").focus();
    await user.keyboard(" ");
    expect(item("Bài 1")).toHaveAttribute("aria-checked", "true");
    expect(item("Chương 1")).toHaveAttribute("aria-checked", "mixed");
    expect(item("Toán 6")).toHaveAttribute("aria-checked", "mixed");
    await user.click(item("Chương 2"));
    // Chương 2: Bài 3 checked, the disabled Bài 4 left alone → the branch counts as checked.
    expect(item("Chương 2")).toHaveAttribute("aria-checked", "true");
    expect(item("Bài 4")).toHaveAttribute("aria-checked", "false");
    await user.click(item("Bài 2"));
    expect(item("Toán 6")).toHaveAttribute("aria-checked", "true");
    expect(document.querySelector("output")!.textContent!.split(",").sort()).toEqual(["b1", "b2", "b3", "c1", "c2", "toan6"].sort());
    // Unchecking the root clears every enabled descendant.
    await user.click(item("Toán 6"));
    expect(document.querySelector("output")!.textContent).toBe("");
  });

  it("loads async children with a spinner and aria-busy", async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    function Async() {
      const [items, setItems] = useState(curriculum);
      return (
        <Tree
          label="Môn"
          items={items}
          onLoadChildren={(it) =>
            new Promise<void>((r) => {
              resolve = () => {
                setItems((list) => list.map((x) => (x.value === it.value ? { ...x, children: [{ value: "v1", label: "Bài thơ" }] } : x)));
                r();
              };
            })
          }
        />
      );
    }
    render(<Async />);
    item("Ngữ văn 6").focus();
    await user.keyboard("{ArrowRight}");
    expect(item("Ngữ văn 6")).toHaveAttribute("aria-busy", "true");
    await act(async () => resolve());
    await waitFor(() => expect(item("Ngữ văn 6")).not.toHaveAttribute("aria-busy"));
    expect(item("Bài thơ")).toBeInTheDocument();
  });

  it("drag and drop and Alt + arrows report moves; a row can't go into its own subtree", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Tree label="Bài" items={curriculum} defaultExpanded={["toan6", "c1"]} draggable onMove={onMove} />);
    const c1 = item("Chương 1");
    expect(c1).toHaveAttribute("draggable", "true");
    fireEvent.dragStart(c1, { dataTransfer: { setData() {}, effectAllowed: "" } });
    fireEvent.dragOver(item("Bài 1"));
    fireEvent.drop(item("Bài 1"));
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.dragStart(c1, { dataTransfer: { setData() {}, effectAllowed: "" } });
    fireEvent.dragOver(item("Ngữ văn 6"));
    fireEvent.drop(item("Ngữ văn 6"));
    expect(onMove).toHaveBeenLastCalledWith({ value: "c1", target: "van6", position: "inside" });
    item("Chương 1").focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(onMove).toHaveBeenLastCalledWith({ value: "c1", target: "c2", position: "after" });
  });

  it("with a height only a window of rows renders, with the full set size", () => {
    const many: TreeItem[] = Array.from({ length: 10_000 }, (_, i) => ({ value: `r${i}`, label: `Học sinh ${i + 1}` }));
    render(<Tree label="Danh sách" items={many} height={440} />);
    const rows = screen.getAllByRole("treeitem");
    expect(rows.length).toBeLessThan(60);
    expect(rows[0]).toHaveAttribute("aria-setsize", "10000");
  });

  it("query keeps matches and their ancestors, open, accent-insensitive, with the match marked", () => {
    render(<Tree label="Bài" items={curriculum} query="duong thang" />);
    expect(screen.getAllByRole("treeitem").map((r) => r.textContent)).toEqual([
      "Toán 6",
      "Chương 2. Hình học",
      "Bài 3. Điểm, đường thẳng",
    ]);
    expect([...item("Bài 3").querySelectorAll("mark")].map((m) => m.textContent)).toEqual(["đường", "thẳng"]);
  });
});

describe("TreeSelect", () => {
  it("single: opens a tree, a pick closes it and shows the label; search filters", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TreeSelect label="Bài học" items={curriculum} placeholder="Chọn bài" onValueChange={onValueChange} />);
    const field = screen.getByRole("combobox", { name: /Bài học/ });
    expect(field).toHaveAttribute("aria-haspopup", "tree");
    await user.click(field);
    const search = await screen.findByRole("searchbox");
    await waitFor(() => expect(search).toHaveFocus());
    await user.type(search, "tap hop");
    expect(within(screen.getByRole("tree")).getAllByRole("treeitem")).toHaveLength(3);
    await user.click(item("Bài 1"));
    expect(onValueChange).toHaveBeenLastCalledWith("b1");
    await waitFor(() => expect(screen.queryByRole("tree")).toBeNull());
    expect(screen.getByRole("combobox")).toHaveTextContent("Bài 1. Tập hợp");
  });

  it("selectableBranches={false} only opens a branch", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TreeSelect label="Bài học" items={curriculum} selectableBranches={false} searchable={false} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("treeitem", { name: /Toán 6/ }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item("Toán 6")).toHaveAttribute("aria-expanded", "true");
  });

  it("multiple: chips with a remove button; the menu stays open", async () => {
    const user = userEvent.setup();
    function Multi() {
      const [v, setV] = useState<string[]>(["b1"]);
      return <TreeSelect label="Bài" items={curriculum} multiple value={v} onValueChange={setV} defaultExpanded={["toan6", "c1"]} />;
    }
    render(<Multi />);
    expect(screen.getByText("Bài 1. Tập hợp")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("treeitem", { name: /Bài 2/ }));
    expect(screen.getByRole("tree")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bỏ Bài 2. Cách ghi số tự nhiên" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bỏ Bài 1. Tập hợp" }));
    expect(screen.queryByRole("button", { name: "Bỏ Bài 1. Tập hợp" })).toBeNull();
  });

  it("checkable reports by strategy: parent (default), child, all", async () => {
    const user = userEvent.setup();
    for (const [strategy, expected] of [
      ["parent", ["c1"]],
      ["child", ["b1", "b2"]],
      ["all", ["c1", "b1", "b2"]],
    ] as const) {
      const onValueChange = vi.fn();
      const { unmount } = render(
        <TreeSelect label="Phạm vi" items={curriculum} checkable showCheckedStrategy={strategy} defaultExpanded={["toan6"]} onValueChange={onValueChange} />,
      );
      await user.click(screen.getByRole("combobox"));
      await user.click(await screen.findByRole("treeitem", { name: /Chương 1/ }));
      expect([...onValueChange.mock.lastCall![0]].sort()).toEqual([...expected].sort());
      unmount();
    }
  });
});

describe("Upload helpers", () => {
  it("formatFileSize: B under 1 KB, one decimal under 10, none from 10, locale decimal mark", () => {
    const table: [number, string, string][] = [
      [0, "0 B", "0 B"],
      [512, "512 B", "512 B"],
      [1024, "1 KB", "1 KB"],
      [1536, "1,5 KB", "1.5 KB"],
      [524_288, "512 KB", "512 KB"],
      [1_258_291, "1,2 MB", "1.2 MB"],
      [12_582_912, "12 MB", "12 MB"],
      [1_048_000, "1023 KB", "1023 KB"],
      [5 * 1024 ** 3, "5 GB", "5 GB"],
    ];
    for (const [bytes, vi_, en] of table) {
      expect(formatFileSize(bytes, "vi")).toBe(vi_);
      expect(formatFileSize(bytes, "en")).toBe(en);
    }
  });

  it("acceptsFile: extensions, MIME wildcards (by extension when the type is unknown), exact types", () => {
    expect(acceptsFile({ name: "de.PDF", type: "" }, ".pdf")).toBe(true);
    expect(acceptsFile({ name: "anh.png", type: "image/png" }, "image/*")).toBe(true);
    expect(acceptsFile({ name: "anh.heic", type: "" }, "image/*")).toBe(true);
    expect(acceptsFile({ name: "bai.docx", type: "" }, "image/*,.pdf")).toBe(false);
    expect(acceptsFile({ name: "a.zip", type: "application/zip" }, "application/zip")).toBe(true);
    expect(acceptsFile({ name: "a.mp4", type: "video/mp4" }, "image/*")).toBe(false);
    expect(acceptsFile({ name: "anything", type: "" }, undefined)).toBe(true);
  });
});

const file = (name: string, size: number, type = "") => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("Upload", () => {
  it("uncontrolled: picked files join the list; remove takes one out", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    render(<Upload label="Bài nộp" onSelect={onSelect} onValueChange={onValueChange} />);
    expect(screen.getByRole("group", { name: "Bài nộp" })).toBeInTheDocument();
    const input = screen.getByLabelText("Bài nộp", { selector: "input" });
    await user.upload(input, [file("bai-tap.pdf", 1_258_291, "application/pdf"), file("anh.png", 2048, "image/png")]);
    expect(onSelect).toHaveBeenCalledWith([expect.any(File), expect.any(File)]);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("1,2 MB")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xoá bai-tap.pdf" }));
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(1);
    expect(onValueChange.mock.lastCall![0].map((f: UploadFile) => f.name)).toEqual(["anh.png"]);
  });

  it("rejects by type, size and count, with the message in the error slot", async () => {
    const onReject = vi.fn();
    const onSelect = vi.fn();
    render(<Upload label="Ảnh" variant="dropzone" accept="image/*" maxSize={1024 * 1024} maxCount={2} onReject={onReject} onSelect={onSelect} />);
    const zone = screen.getByRole("button", { name: /Kéo thả tệp vào đây/ });
    fireEvent.dragEnter(zone);
    expect(zone.className).toContain("border-accent");
    fireEvent.drop(zone, {
      dataTransfer: { files: [file("a.png", 10, "image/png"), file("de.pdf", 10, "application/pdf"), file("to.png", 3 * 1024 * 1024, "image/png"), file("b.png", 10, "image/png"), file("c.png", 10, "image/png")] },
    });
    expect(onSelect.mock.lastCall![0].map((f: File) => f.name)).toEqual(["a.png", "b.png"]);
    expect(onReject.mock.lastCall![0].map((r: { reason: string }) => r.reason)).toEqual(["type", "size", "count"]);
    const message = screen.getByText(/de\.pdf: không nhận loại tệp này/);
    expect(message).toHaveTextContent("to.png lớn hơn 1 MB");
    expect(message).toHaveTextContent("Chỉ nhận tối đa 2 tệp");
    expect(message.closest("[aria-live]")).toBeInTheDocument();
    // At the limit the zone goes away.
    expect(screen.queryByRole("button", { name: /Kéo thả/ })).toBeNull();
  });

  it("controlled rows show progress, failures with retry, and links when done", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const files: UploadFile[] = [
      { id: "1", name: "bai.pdf", size: 2048, status: "uploading", progress: 40 },
      { id: "2", name: "de.docx", status: "error", error: "Mất kết nối" },
      { id: "3", name: "anh.png", status: "done", url: "https://example.com/anh.png" },
    ];
    render(<Upload label="Tệp" value={files} onRetry={onRetry} />);
    expect(screen.getByRole("progressbar", { name: "Đang tải lên bai.pdf" })).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByText("Mất kết nối")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Thử lại de.docx" }));
    expect(onRetry).toHaveBeenCalledWith(files[1]);
    expect(screen.getByRole("link", { name: "anh.png" })).toHaveAttribute("href", "https://example.com/anh.png");
  });

  it("picture-card: tiles with alt text; the add tile hides at maxCount; English strings", () => {
    const files: UploadFile[] = [
      { id: "1", name: "lop.png", status: "done", thumbnail: "blob:1" },
      { id: "2", name: "san.png", status: "uploading", progress: 70 },
    ];
    const { rerender } = render(
      <ThemeProvider locale="en" scoped>
        <Upload label="Photos" variant="picture-card" maxCount={3} value={files} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("img", { name: "lop.png" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add image/ })).toBeInTheDocument();
    rerender(
      <ThemeProvider locale="en" scoped>
        <Upload label="Photos" variant="picture-card" maxCount={2} value={files} />
      </ThemeProvider>,
    );
    expect(screen.queryByRole("button", { name: /Add image/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove san.png" })).toBeInTheDocument();
  });

  it("onRemove returning false keeps the file; the camera button stays hidden without a coarse pointer", async () => {
    const user = userEvent.setup();
    render(<Upload label="Tệp" camera defaultValue={[{ id: "1", name: "a.pdf", status: "done" }]} onRemove={() => false} />);
    await user.click(screen.getByRole("button", { name: "Xoá a.pdf" }));
    expect(screen.getByText("a.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chụp ảnh" })).toBeNull();
  });
});
