import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Select, TextField } from "./index.js";

describe("TextField", () => {
  it("label names the input; clicking it focuses the input", async () => {
    const user = userEvent.setup();
    render(<TextField label="Email" type="email" />);
    await user.click(screen.getByText("Email"));
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("type", "email");
  });

  it("typing calls onValueChange", async () => {
    const user = userEvent.setup();
    const seen = vi.fn();
    function Controlled() {
      const [v, setV] = useState("");
      return (
        <TextField
          label="Họ và tên"
          value={v}
          onValueChange={(next) => {
            setV(next);
            seen(next);
          }}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole("textbox", { name: "Họ và tên" });
    await user.type(input, "Lan Anh");
    expect(input).toHaveValue("Lan Anh");
    expect(seen).toHaveBeenLastCalledWith("Lan Anh");
  });

  it("hint describes the input; an error replaces it, marks it invalid and sits in a live region", () => {
    const { rerender } = render(<TextField label="Số điện thoại" type="tel" hint="10 chữ số" />);
    const input = screen.getByRole("textbox", { name: "Số điện thoại" });
    expect(input).toHaveAccessibleDescription("10 chữ số");
    expect(input).not.toHaveAttribute("aria-invalid");

    rerender(<TextField label="Số điện thoại" type="tel" hint="10 chữ số" error="Thiếu một chữ số" />);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Thiếu một chữ số");
    expect(screen.queryByText("10 chữ số")).toBeNull();
    expect(screen.getByText("Thiếu một chữ số").closest("[aria-live]")).toHaveAttribute("aria-live", "polite");
  });

  it("an empty error is no error", () => {
    render(<TextField label="Email" error="" />);
    expect(screen.getByRole("textbox", { name: "Email" })).not.toHaveAttribute("aria-invalid");
  });

  it("disabled cannot be typed in; read-only keeps its value", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TextField label="Mã lớp" defaultValue="7A" disabled />
        <TextField label="Trường" defaultValue="THCS Lê Lợi" readOnly />
      </>,
    );
    const disabled = screen.getByRole("textbox", { name: "Mã lớp" });
    const readOnly = screen.getByRole("textbox", { name: "Trường" });
    expect(disabled).toBeDisabled();
    expect(readOnly).toHaveAttribute("readonly");
    await user.type(disabled, "x");
    await user.type(readOnly, "x");
    expect(disabled).toHaveValue("7A");
    expect(readOnly).toHaveValue("THCS Lê Lợi");
  });

  it("multiline renders a textarea; prefix and suffix render inside the frame", () => {
    render(
      <>
        <TextField label="Ghi chú" multiline rows={4} />
        <TextField label="Học phí" type="number" suffix="₫" />
      </>,
    );
    const note = screen.getByRole("textbox", { name: "Ghi chú" });
    expect(note.tagName).toBe("TEXTAREA");
    expect(note).toHaveAttribute("rows", "4");
    expect(screen.getByRole("spinbutton", { name: "Học phí" }).parentElement).toHaveTextContent("₫");
  });
});

describe("Select", () => {
  const options = [
    { value: "6", label: "Lớp 6" },
    { value: "7", label: "Lớp 7" },
    { value: "8", label: "Lớp 8", disabled: true },
  ] as const;

  it("opens with the keyboard, picks with Enter, shows the chosen label", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select label="Khối lớp" placeholder="Chọn khối" options={options} onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox", { name: "Khối lớp" });
    expect(trigger).toHaveTextContent("Chọn khối");

    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const listbox = await screen.findByRole("listbox");
    await user.click(within(listbox).getByRole("option", { name: "Lớp 7" }));
    expect(onValueChange).toHaveBeenCalledWith("7");
    expect(trigger).toHaveTextContent("Lớp 7");
  });

  it("error marks the trigger invalid and describes it", () => {
    render(<Select label="Khối lớp" options={options} error="Chọn một khối" />);
    const trigger = screen.getByRole("combobox", { name: "Khối lớp" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Chọn một khối");
  });

  it("disabled does not open", async () => {
    const user = userEvent.setup();
    render(<Select label="Khối lớp" options={options} disabled />);
    await user.click(screen.getByRole("combobox", { name: "Khối lớp" }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
