import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Autocomplete } from "./autocomplete.js";
import { CodeInput, normalizeCode } from "./code-input.js";
import { findMentionQuery, Mentions } from "./mentions.js";
import { NumberField } from "./number-field.js";
import { PasswordField, passwordStrength } from "./password-field.js";
import { SearchField } from "./search-field.js";
import { Space } from "./space.js";
import { TextField } from "./text-field.js";
import { foldText, matchRanges, textMatches } from "./text-match.js";
import { ThemeProvider } from "./theme-provider.js";

/*
 * The shared matching table. Flutter's ThTextMatch runs the same cases (test/data_entry_text_test.dart): keep the
 * two in step.
 */
describe("text matching (accent-insensitive)", () => {
  it.each([
    ["Lê Lợi", "le loi", true],
    ["Nguyễn Lan Anh", "nguyen", true],
    ["Nguyễn Lan Anh", "anh lan", true],
    ["Đặng Thùy Trâm", "dang", true],
    ["Đặng Thùy Trâm", "TRAM", true],
    ["Phường Bến Thành", "ben thanh", true],
    ["Lế Lợi", "le loi", true], // decomposed (NFD) input
    ["Toán", "toan hoc", false],
    ["Lan", "lan anh", false],
    ["Hà Nội", "", true],
  ])("%j matches %j → %s", (text, query, expected) => {
    expect(textMatches(text, query)).toBe(expected);
  });

  /* Flutter's `matchTable` (test/data_entry_text_test.dart), row for row. */
  const table: [string, string, boolean, string[]][] = [
    ["Lê Lợi", "le loi", true, ["Lê", "Lợi"]],
    ["THCS Lê Lợi", "lê lợi", true, ["Lê", "Lợi"]],
    ["Nguyễn Lan Anh", "nguyen", true, ["Nguyễn"]],
    ["Đặng Thu Hà", "dang", true, ["Đặng"]],
    ["Đặng Thu Hà", "DANG HA", true, ["Đặng", "Hà"]],
    ["Nguyễn Lan Anh", "anh lan", true, ["Lan", "Anh"]],
    ["Nguyễn Lan Anh", "an", true, ["an", "An"]],
    ["Trường THPT Phan Bội Châu", "boi chau", true, ["Bội", "Châu"]],
    ["Le\u0302 Lo\u031b\u0323i", "le loi", true, ["Le\u0302", "Lo\u031b\u0323i"]],
    ["Le\u0302 Lo\u031b\u0323i", "Lê", true, ["Le\u0302"]],
    ["Crème brûlée", "creme brulee", true, ["Crème", "brûlée"]],
    ["Lê Lợi", "le loc", false, []],
    ["Hà Nội", "ha noi x", false, []],
    ["Toán", "", true, []],
    ["Toán", "   ", true, []],
  ];
  it.each(table)("%j ~ %j → %s %j", (text, query, matches, marks) => {
    expect(textMatches(text, query)).toBe(matches);
    expect(matchRanges(text, query).map(([a, b]) => text.slice(a, b))).toEqual(marks);
  });

  it("overlapping words merge into one range", () => {
    expect(matchRanges("Nguyễn", "nguy uyen")).toEqual([[0, 6]]);
  });

  it("folds case, accents and đ", () => {
    expect(foldText("Đặng Lê ỨNG")).toBe("dang le ung");
  });

  it("ranges point into the original string, accents included", () => {
    expect(matchRanges("THCS Lê Lợi", "le loi")).toEqual([
      [5, 7],
      [8, 11],
    ]);
    expect(matchRanges("Nguyễn Lan Anh", "an")).toEqual([
      [8, 10],
      [11, 13],
    ]);
    // NFD: the match runs over the combining marks of its last letter
    expect(matchRanges("Lế", "le")).toEqual([[0, 4]]);
    expect(matchRanges("Toán", "hoc")).toEqual([]);
  });
});

describe("TextField extensions", () => {
  it("sizes and variants keep the input usable; v0.1 call sites render the same frame", () => {
    render(
      <>
        <TextField label="Nhỏ" size="sm" variant="filled" />
        <TextField label="Mặc định" />
      </>,
    );
    const frame = screen.getByRole("textbox", { name: "Mặc định" }).parentElement!;
    expect(frame.className).toContain("h-control-md");
    expect(frame.className).toContain("border-rule-strong");
    expect(screen.getByRole("textbox", { name: "Nhỏ" }).parentElement!.className).toContain("h-control-sm");
  });

  it("clearable empties the field, calls onClear and keeps focus", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<TextField label="Tên" defaultValue="Lan" clearable onClear={onClear} />);
    const input = screen.getByRole("textbox", { name: "Tên" });
    await user.click(screen.getByRole("button", { name: "Xoá nội dung" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(onClear).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Xoá nội dung" })).toBeNull();
  });

  it("no clear button when disabled or read-only", () => {
    render(
      <>
        <TextField label="A" defaultValue="x" clearable disabled />
        <TextField label="B" defaultValue="x" clearable readOnly />
      </>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("counter shows count/max and the limit is in the description", async () => {
    const user = userEvent.setup();
    render(<TextField label="Lời nhắn" counter maxLength={10} />);
    const input = screen.getByRole("textbox", { name: "Lời nhắn" });
    await user.type(input, "Xin chào bạn ơi");
    expect(input).toHaveValue("Xin chào b");
    expect(screen.getByText("10/10")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(/Tối đa 10 ký tự/);
  });

  it("addons sit outside the frame, joined, and every piece can be joined by a compact Space", () => {
    const { container } = render(
      <Space compact label="Địa chỉ">
        <TextField label="Tên miền" addonBefore="https://" addonAfter=".thichhoc.com" />
      </Space>,
    );
    const joined = container.querySelectorAll("[data-th-join]");
    expect([...joined].map((e) => e.textContent)).toEqual(["https://", "", ".thichhoc.com"]);
    expect(screen.getByRole("textbox", { name: "Tên miền" }).closest("[data-th-join]")).toBe(joined[1]);
  });

  it("hideLabel keeps the accessible name", () => {
    render(<TextField label="Tìm" hideLabel />);
    expect(screen.getByRole("textbox", { name: "Tìm" })).toBeInTheDocument();
    expect(screen.getByText("Tìm")).toHaveClass("sr-only");
  });

  it("autosize multiline has no resize handle", () => {
    render(<TextField label="Ghi chú" multiline autosize rows={2} maxRows={5} />);
    const area = screen.getByRole("textbox", { name: "Ghi chú" });
    expect(area.tagName).toBe("TEXTAREA");
    expect(area).toHaveClass("resize-none");
  });

  it("a press on the frame focuses the input", async () => {
    const user = userEvent.setup();
    render(<TextField label="Email" prefix={<span>@</span>} />);
    await user.click(screen.getByText("@"));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
  });
});

describe("PasswordField", () => {
  it("toggles visibility with a renamed button and keeps focus in the input", async () => {
    const user = userEvent.setup();
    render(<PasswordField label="Mật khẩu" defaultValue="bimat123" />);
    const input = screen.getByLabelText("Mật khẩu", { selector: "input" });
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
    await user.click(screen.getByRole("button", { name: "Hiện mật khẩu" }));
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Ẩn mật khẩu" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it.each([
    ["abc", "weak"],
    ["abcdefgh", "weak"],
    ["abcdefgh1", "weak"],
    ["Abcdefgh1", "fair"],
    ["Abcdefgh1!", "good"],
    ["Học-sinh-giỏi-2026!", "strong"],
  ] as const)("passwordStrength(%j) = %s", (v, level) => {
    expect(passwordStrength(v)).toBe(level);
  });

  it("the meter names its level in text", async () => {
    const user = userEvent.setup();
    render(<PasswordField label="Mật khẩu mới" showStrength />);
    const input = screen.getByLabelText("Mật khẩu mới", { selector: "input" });
    expect(input).toHaveAttribute("autocomplete", "new-password");
    await user.type(input, "Abcdefgh1!");
    expect(screen.getByText("Khá").closest("[aria-live]")).toHaveTextContent("Độ mạnh mật khẩu: Khá");
  });
});

describe("SearchField", () => {
  it("is a hidden-label search box; Enter calls onSearch", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchField onSearch={onSearch} />);
    expect(screen.getByRole("search")).toBeInTheDocument();
    const box = screen.getByRole("searchbox", { name: "Tìm kiếm" });
    await user.type(box, "phân số{Enter}");
    expect(onSearch).toHaveBeenCalledWith("phân số");
    expect(screen.getByRole("button", { name: "Xoá nội dung" })).toBeInTheDocument();
  });

  it("recent searches show while focused and empty; picking one searches", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchField recent={["hình học", "lớp 7A"]} onSearch={onSearch} />);
    expect(screen.queryByText("Tìm gần đây")).toBeNull();
    await user.click(screen.getByRole("searchbox"));
    const list = screen.getByRole("list", { name: "Tìm gần đây" });
    await user.click(within(list).getByRole("button", { name: "lớp 7A" }));
    expect(onSearch).toHaveBeenCalledWith("lớp 7A");
    expect(screen.getByRole("searchbox")).toHaveValue("lớp 7A");
  });

  it("loading marks the frame busy and shows a spinner", () => {
    render(<SearchField loading defaultValue="toán" />);
    expect(screen.getByRole("status", { name: "Đang tải" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox").closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
  });
});

describe("CodeInput", () => {
  it.each([
    ["739204", "739204"],
    ["739 204", "739204"],
    ["739-204-9", "739204"],
    ["ab12", "12"],
    ["", ""],
  ])("normalizeCode(%j) = %j", (input, out) => {
    expect(normalizeCode(input, 6)).toBe(out);
  });

  function Controlled({ onComplete, error }: { onComplete?: (v: string) => void; error?: string }) {
    const [v, setV] = useState("");
    return <CodeInput label="Mã xác nhận" value={v} onValueChange={setV} onComplete={onComplete} error={error} />;
  }

  it("typing fills the cells, skips letters; six digits complete once", async () => {
    const user = userEvent.setup();
    const done = vi.fn();
    const { container } = render(<Controlled onComplete={done} />);
    const input = screen.getByRole("textbox", { name: "Mã xác nhận" });
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    await user.type(input, "73a9204");
    expect(input).toHaveValue("739204");
    expect([...container.querySelectorAll("[data-th-cell=filled]")].map((c) => c.textContent).join("")).toBe("739204");
    expect(done).toHaveBeenCalledExactlyOnceWith("739204");
  });

  it("pasting a formatted code fills the row; Backspace removes the last digit", async () => {
    const user = userEvent.setup();
    const done = vi.fn();
    render(<Controlled onComplete={done} />);
    const input = screen.getByRole("textbox", { name: "Mã xác nhận" });
    await user.click(input);
    await user.paste("739 204");
    expect(done).toHaveBeenCalledWith("739204");
    await user.type(input, "{Backspace}");
    expect(input).toHaveValue("73920");
  });

  it("the error describes the input", () => {
    render(<Controlled error="Mã không đúng hoặc đã hết hạn" />);
    const input = screen.getByRole("textbox", { name: "Mã xác nhận" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Mã không đúng hoặc đã hết hạn");
  });
});

describe("NumberField", () => {
  it("formats Vietnamese grouping, steps with the buttons and arrows, clamps at the bounds", async () => {
    const user = userEvent.setup();
    const seen = vi.fn();
    render(<NumberField label="Số học sinh" defaultValue={1000000} step={1} max={1000001} onValueChange={seen} />);
    const input = screen.getByRole("textbox", { name: "Số học sinh" });
    expect(input).toHaveValue("1.000.000");
    await user.click(screen.getByRole("button", { name: "Tăng" }));
    expect(seen).toHaveBeenLastCalledWith(1000001);
    expect(input).toHaveValue("1.000.001");
    await user.click(screen.getByRole("button", { name: "Tăng" }));
    expect(input).toHaveValue("1.000.001");
    input.focus();
    await user.keyboard("{ArrowDown}");
    expect(seen).toHaveBeenLastCalledWith(1000000);
  });

  it("decimal comma in Vietnamese, point in English", () => {
    render(
      <>
        <NumberField label="Điểm" defaultValue={7.5} decimals={1} />
        <ThemeProvider locale="en" scoped>
          <NumberField label="Score" defaultValue={1234.5} decimals={1} />
        </ThemeProvider>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Điểm" })).toHaveValue("7,5");
    expect(screen.getByRole("textbox", { name: "Score" })).toHaveValue("1,234.5");
  });

  it("currency shows đ and says the unit", () => {
    render(<NumberField label="Học phí" defaultValue={1500000} currency />);
    const input = screen.getByRole("textbox", { name: "Học phí" });
    expect(input).toHaveValue("1.500.000");
    expect(input.closest("[data-th-join]")).toHaveTextContent("đ");
    expect(input).toHaveAccessibleDescription("đồng");
  });

  it("steppers are out of the tab order and gone when read-only", () => {
    const { rerender } = render(<NumberField label="Số lượng" defaultValue={1} />);
    expect(screen.getByRole("button", { name: "Giảm" })).toHaveAttribute("tabindex", "-1");
    rerender(<NumberField label="Số lượng" defaultValue={1} readOnly />);
    expect(screen.queryByRole("button", { name: "Giảm" })).toBeNull();
  });
});

describe("Autocomplete", () => {
  const schools = ["THCS Lê Lợi", "THPT Lê Quý Đôn", "THCS Nguyễn Du", { value: "THPT Lê Lợi", description: "Quận 3" }];

  it("filters without accents, marks the match and picks with the keyboard", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    render(<Autocomplete label="Trường học" options={schools} onSelect={onSelect} onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox", { name: "Trường học" });
    await user.type(input, "le loi");
    const listbox = await screen.findByRole("listbox");
    const options = within(listbox).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["THCS Lê Lợi", "THPT Lê LợiQuận 3"]);
    expect(options[0]!.querySelectorAll("mark")).toHaveLength(2);
    expect(options[0]!.querySelector("mark")).toHaveTextContent("Lê");
    expect(screen.getByText("2 kết quả")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(input).toHaveValue("THCS Lê Lợi");
    expect(onSelect).toHaveBeenCalledWith("THCS Lê Lợi");
    expect(onValueChange).toHaveBeenLastCalledWith("THCS Lê Lợi");
  });

  it("says when nothing matches; filter=null shows async options as given", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Autocomplete label="Trường" options={schools} />);
    await user.type(screen.getByRole("combobox", { name: "Trường" }), "xyz");
    expect(await screen.findByText("Không có kết quả")).toBeInTheDocument();
    rerender(<Autocomplete label="Trường" options={["Kết quả từ máy chủ"]} filter={null} />);
    expect(await screen.findByRole("option", { name: "Kết quả từ máy chủ" })).toBeInTheDocument();
  });
});

describe("Mentions", () => {
  it.each([
    ["Cảm ơn @la", 10, "@", "la"],
    ["@", 1, "@", ""],
    ["#toan bài", 5, "#", "toan"],
  ])("findMentionQuery(%j, %i) opens %s with %j", (text, caret, trigger, query) => {
    expect(findMentionQuery(text, caret, ["@", "#"])).toMatchObject({ trigger, query });
  });

  it.each([
    ["lan@thichhoc", 12],
    ["@lan anh", 8],
  ])("findMentionQuery(%j, %i) stays closed", (text, caret) => {
    expect(findMentionQuery(text, caret, ["@", "#"])).toBeNull();
  });

  it("@ suggests people; Enter inserts the mention and a space", async () => {
    const user = userEvent.setup();
    const onMention = vi.fn();
    const people = [
      { value: "lan.anh", label: "Lan Anh" },
      { value: "lan.huong", label: "Lan Hương" },
      { value: "minh", label: "Minh" },
    ];
    render(<Mentions label="Bình luận" sources={{ "@": people, "#": [] }} onMention={onMention} />);
    const area = screen.getByRole("textbox", { name: "Bình luận" });
    await user.type(area, "Cảm ơn @huong");
    const combo = screen.getByRole("combobox", { name: "Bình luận" });
    expect(combo).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option").map((o) => o.textContent)).toEqual(["Lan Hương"]);
    await user.keyboard("{Enter}");
    expect(combo).toHaveValue("Cảm ơn @lan.huong ");
    expect(onMention).toHaveBeenCalledWith("@", people[1]);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("Esc closes the popup and keeps the text", async () => {
    const user = userEvent.setup();
    render(<Mentions label="Ghi chú" sources={{ "#": [{ value: "toan", label: "Toán" }] }} />);
    const area = screen.getByRole("textbox", { name: "Ghi chú" });
    await user.type(area, "#to");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(area).toHaveValue("#to");
    await act(async () => {});
  });
});
