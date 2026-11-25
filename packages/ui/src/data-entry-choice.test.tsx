import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { CheckboxGroup, ColorPicker, colorPresets, RadioGroup, Rating, Slider, ThemeProvider } from "./index.js";

describe("CheckboxGroup", () => {
  const options = [
    { value: "toan", label: "Toán" },
    { value: "van", label: "Ngữ văn" },
    { value: "anh", label: "Tiếng Anh", disabled: true },
  ];

  it("is a group named by its label; ticking reports the values in option order", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<CheckboxGroup label="Môn học" options={options} defaultValue={["van"]} onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "Môn học" });
    await user.click(within(group).getByRole("checkbox", { name: "Toán" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["toan", "van"]);
    expect(within(group).getByRole("checkbox", { name: "Toán" })).toBeChecked();
  });

  it("select all ticks every enabled option, is mixed while some are, and unticks them all", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [v, setV] = useState<string[]>(["toan"]);
      return <CheckboxGroup label="Môn học" options={options} value={v} onValueChange={setV} selectAll />;
    }
    render(<Controlled />);
    const parent = screen.getByRole("checkbox", { name: "Chọn tất cả" });
    expect(parent).toHaveAttribute("aria-checked", "mixed");
    await user.click(parent);
    expect(parent).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("checkbox", { name: "Ngữ văn" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Tiếng Anh" })).not.toBeChecked();
    await user.click(parent);
    expect(parent).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("checkbox", { name: "Toán" })).not.toBeChecked();
  });

  it("error describes the group and sits in a live region", () => {
    render(<CheckboxGroup label="Môn học" options={options} hint="Chọn tuỳ ý" error="Chọn ít nhất một môn" />);
    const group = screen.getByRole("group", { name: "Môn học" });
    expect(group).toHaveAccessibleDescription("Chọn ít nhất một môn");
    expect(screen.queryByText("Chọn tuỳ ý")).toBeNull();
    expect(screen.getByText("Chọn ít nhất một môn").closest("[aria-live]")).toHaveAttribute("aria-live", "polite");
  });

  it("disabled ticks nothing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<CheckboxGroup label="Môn học" options={options} disabled onValueChange={onValueChange} />);
    await user.click(screen.getByRole("checkbox", { name: "Toán" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("RadioGroup layout=buttons", () => {
  const options = [
    { value: "ngay", label: "Ngày" },
    { value: "tuan", label: "Tuần" },
    { value: "thang", label: "Tháng", disabled: true },
  ];

  it("renders joined radios named by their text; clicking and arrows pick, skipping disabled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RadioGroup label="Xem theo" layout="buttons" options={options} onValueChange={onValueChange} />);
    const group = screen.getByRole("radiogroup", { name: "Xem theo" });
    await user.click(within(group).getByRole("radio", { name: "Ngày" }));
    expect(onValueChange).toHaveBeenLastCalledWith("ngay");
    expect(within(group).getByRole("radio", { name: "Ngày" })).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith("tuan");
    await user.click(within(group).getByRole("radio", { name: "Tháng" }));
    expect(onValueChange).not.toHaveBeenCalledWith("thang");
  });

  it("list stays the default layout", () => {
    render(<RadioGroup label="Gói" options={[{ value: "a", label: "Gói A", description: "Một tháng" }]} />);
    expect(screen.getByRole("radio", { name: "Gói A" })).toHaveAccessibleDescription("Một tháng");
  });
});

describe("Rating", () => {
  it("is a slider with a spoken value; arrows, Home and End change it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Rating label="Đánh giá bài học" defaultValue={3} onValueChange={onValueChange} />);
    const slider = screen.getByRole("slider", { name: "Đánh giá bài học" });
    expect(slider).toHaveAttribute("aria-valuetext", "3 trên 5 sao");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    await user.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith(5);
  });

  it("half steps use the decimal comma in Vietnamese and announce the label word", async () => {
    const user = userEvent.setup();
    render(<Rating label="Chất lượng" defaultValue={3} allowHalf labels={["Tệ", "Tạm", "Được", "Tốt", "Tuyệt"]} />);
    const slider = screen.getByRole("slider", { name: "Chất lượng" });
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(slider).toHaveAttribute("aria-valuetext", "3,5 trên 5 sao, Tốt");
    expect(screen.getByText("Tốt")).toBeInTheDocument();
  });

  it("English: dot decimals and the English string", () => {
    render(
      <ThemeProvider locale="en" scoped>
        <Rating label="Quality" value={2.5} allowHalf />
      </ThemeProvider>,
    );
    expect(screen.getByRole("slider", { name: "Quality" })).toHaveAttribute("aria-valuetext", "2.5 of 5 stars");
  });

  it("clicking a star sets it; clicking the current value clears it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    function Controlled() {
      const [v, setV] = useState(0);
      return (
        <Rating
          label="Đánh giá"
          value={v}
          onValueChange={(n) => {
            setV(n);
            onValueChange(n);
          }}
        />
      );
    }
    const { container } = render(<Controlled />);
    const stars = container.querySelectorAll("[role=slider] > span");
    await user.click(stars[3]!);
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    await user.click(stars[3]!);
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("read-only is an image with the value, not focusable", () => {
    render(<Rating label="Điểm trung bình" value={4.5} allowHalf readOnly />);
    const img = screen.getByRole("img", { name: "Điểm trung bình: 4,5 trên 5 sao" });
    expect(img).not.toHaveAttribute("tabindex");
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("disabled does not change; a name submits the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<Rating label="Đánh giá" defaultValue={2} disabled name="rating" onValueChange={onValueChange} />);
    const slider = screen.getByRole("slider", { name: "Đánh giá" });
    expect(slider).toHaveAttribute("aria-disabled", "true");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    await user.click(container.querySelectorAll("[role=slider] > span")[4]!);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(container.querySelector("input[name=rating]")).toHaveValue("2");
  });
});

describe("Slider", () => {
  it("single: a slider named by the label; arrows step and report the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Âm lượng" defaultValue={40} step={5} onValueChange={onValueChange} format={(v) => `${v} %`} />);
    const thumb = screen.getByRole("slider", { name: "Âm lượng" });
    expect(thumb).toHaveAttribute("aria-valuetext", "40 %");
    thumb.focus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(45);
  });

  it("range: two thumbs named from / to, reporting a pair", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Học phí" defaultValue={[20, 80]} onValueChange={onValueChange} />);
    const from = screen.getByRole("slider", { name: "Học phí — từ" });
    const to = screen.getByRole("slider", { name: "Học phí — đến" });
    expect(to).toHaveAttribute("aria-valuenow", "80");
    from.focus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith([21, 80]);
  });

  it("marks write their labels; vertical sets the orientation", () => {
    render(
      <>
        <Slider label="Mức" defaultValue={50} marks={[0, { value: 50, label: "Vừa" }, { value: 100, label: "Cao" }]} />
        <Slider label="Dọc" orientation="vertical" defaultValue={10} />
      </>,
    );
    expect(screen.getByText("Vừa")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Dọc" })).toHaveAttribute("aria-orientation", "vertical");
  });

  it("error describes the thumb; disabled cannot move", () => {
    render(<Slider label="Âm lượng" defaultValue={10} error="Quá nhỏ" disabled />);
    const thumb = screen.getByRole("slider", { name: "Âm lượng" });
    expect(thumb).toHaveAccessibleDescription("Quá nhỏ");
    expect(thumb).toBeDisabled();
  });
});

describe("ColorPicker", () => {
  it("presets are radios named by colour; picking reports the lower-case hex", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPicker label="Màu của lớp" onValueChange={onValueChange} />);
    const group = screen.getByRole("radiogroup", { name: "Màu của lớp" });
    expect(within(group).getAllByRole("radio")).toHaveLength(colorPresets.length);
    await user.click(within(group).getByRole("radio", { name: "Đỏ" }));
    expect(onValueChange).toHaveBeenLastCalledWith(colorPresets.find((p) => p.label === "Đỏ")!.value);
    expect(screen.getByRole("textbox", { name: "Mã màu" })).toHaveValue(colorPresets.find((p) => p.label === "Đỏ")!.value);
  });

  it("a typed hex commits normalised; an invalid one shows the error after leaving the field", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPicker label="Màu" onValueChange={onValueChange} />);
    const hex = screen.getByRole("textbox", { name: "Mã màu" });
    await user.type(hex, "ABC");
    expect(onValueChange).toHaveBeenLastCalledWith("#aabbcc");
    await user.clear(hex);
    await user.type(hex, "xyz");
    expect(screen.queryByText("Mã màu chưa đúng")).toBeNull();
    await user.tab();
    expect(screen.getByText("Mã màu chưa đúng")).toBeInTheDocument();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("allowCustom=false hides the free row; disabled picks nothing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPicker label="Màu" allowCustom={false} disabled onValueChange={onValueChange} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Vàng" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
