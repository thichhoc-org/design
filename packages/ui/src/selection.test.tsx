import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Checkbox, RadioGroup, SegmentedControl, Switch, Tabs } from "./index.js";

describe("Checkbox", () => {
  it("the whole row toggles it; Space toggles it from the keyboard", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox label="Nhận email nhắc học" description="Mỗi tối lúc 20:00" onCheckedChange={onCheckedChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Nhận email nhắc học" });
    expect(box).toHaveAccessibleDescription("Mỗi tối lúc 20:00");
    expect(box).not.toBeChecked();
    await user.click(screen.getByText("Mỗi tối lúc 20:00"));
    expect(box).toBeChecked();
    box.focus();
    await user.keyboard(" ");
    expect(box).not.toBeChecked();
    expect(onCheckedChange.mock.calls.map(([v]) => v)).toEqual([true, false]);
  });

  it("indeterminate is announced as mixed", () => {
    render(<Checkbox label="Chọn tất cả" indeterminate />);
    expect(screen.getByRole("checkbox", { name: "Chọn tất cả" })).toHaveAttribute("aria-checked", "mixed");
  });

  it("disabled does not toggle", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Đồng ý điều khoản" disabled onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox", { name: "Đồng ý điều khoản" });
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("Switch", () => {
  it("role switch; click, Space and Enter flip it", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch label="Chế độ tối" defaultChecked onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "Chế độ tối" });
    expect(sw).toBeChecked();
    await user.click(sw);
    expect(sw).not.toBeChecked();
    sw.focus();
    await user.keyboard(" ");
    await user.keyboard("{Enter}");
    expect(onCheckedChange.mock.calls.map(([v]) => v)).toEqual([false, true, false]);
  });

  it("disabled does not flip", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch label="Âm thanh" disabled onCheckedChange={onCheckedChange} />);
    await user.click(screen.getByRole("switch", { name: "Âm thanh" }));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("RadioGroup", () => {
  const plans = [
    { value: "thang", label: "Theo tháng", description: "99.000 ₫ mỗi tháng" },
    { value: "nam", label: "Theo năm", description: "990.000 ₫ mỗi năm" },
    { value: "tron-doi", label: "Trọn đời", disabled: true },
  ] as const;

  it("a named radiogroup; arrows move and choose, skipping disabled options", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RadioGroup label="Gói học" options={plans} defaultValue="thang" onValueChange={onValueChange} />);
    expect(screen.getByRole("radiogroup", { name: "Gói học" })).toBeInTheDocument();
    const monthly = screen.getByRole("radio", { name: "Theo tháng" });
    const yearly = screen.getByRole("radio", { name: "Theo năm" });
    expect(monthly).toBeChecked();
    expect(yearly).toHaveAccessibleDescription("990.000 ₫ mỗi năm");
    await user.tab();
    expect(monthly).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(yearly).toHaveFocus();
    expect(yearly).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("nam");
    expect(screen.getByRole("radio", { name: "Trọn đời" })).toHaveAttribute("aria-disabled", "true");
  });

  it("cards layout chooses on click; error describes the group", async () => {
    const user = userEvent.setup();
    render(<RadioGroup label="Gói học" options={plans} layout="cards" error="Chọn một gói" />);
    expect(screen.getByRole("radiogroup", { name: "Gói học" })).toHaveAccessibleDescription("Chọn một gói");
    await user.click(screen.getByText("Theo năm"));
    expect(screen.getByRole("radio", { name: "Theo năm" })).toBeChecked();
  });
});

describe("SegmentedControl", () => {
  const views = [
    { value: "tuan", label: "Tuần" },
    { value: "thang", label: "Tháng" },
    { value: "nam", label: "Năm" },
  ] as const;

  it("radio semantics with the first option chosen by default; arrows switch", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<SegmentedControl label="Xem theo" options={views} onValueChange={onValueChange} />);
    expect(screen.getByRole("radiogroup", { name: "Xem theo" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Tuần" })).toBeChecked();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Tháng" })).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("thang");
  });

  it("disabled group ignores clicks", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<SegmentedControl label="Xem theo" options={views} disabled onValueChange={onValueChange} />);
    await user.click(screen.getByRole("radio", { name: "Năm" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Tabs", () => {
  it("tablist with panels; arrow + Enter selects", async () => {
    const user = userEvent.setup();
    render(
      <Tabs
        label="Khoá học"
        items={[
          { value: "tong-quan", label: "Tổng quan", content: <p>Giới thiệu khoá học</p> },
          { value: "bai-hoc", label: "Bài học", content: <p>12 bài học</p> },
        ]}
      />,
    );
    expect(screen.getByRole("tablist", { name: "Khoá học" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Tổng quan" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Giới thiệu khoá học");
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(screen.getByRole("tab", { name: "Bài học" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("12 bài học");
  });
});
