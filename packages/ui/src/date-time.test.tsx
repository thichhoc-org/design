import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  Calendar,
  DatePicker,
  DateRangePicker,
  Form,
  FormField,
  formatDate,
  isoWeek,
  parseDate,
  parseTime,
  strings,
  ThemeProvider,
  TimePicker,
  TimeRangePicker,
  timeSlots,
} from "./index.js";

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

// Thursday 26 November 2026, 10:00 — "today" in every test below.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 26, 10));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("date helpers (same table as Flutter ThDates)", () => {
  it("formats each picker type", () => {
    const s = strings.vi;
    expect(formatDate(d(2026, 11, 26))).toBe("26/11/2026");
    expect(formatDate(d(2026, 11, 26), "week", s)).toBe("Tuần 48, 2026");
    expect(formatDate(d(2026, 11, 1), "month", s)).toBe("11/2026");
    expect(formatDate(d(2026, 10, 1), "quarter", s)).toBe("Quý 4/2026");
    expect(formatDate(d(2026, 1, 1), "year", s)).toBe("2026");
    expect(formatDate(d(2026, 10, 1), "quarter", strings.en)).toBe("Q4 2026");
  });

  it("parses typed days and rejects non-dates", () => {
    for (const t of ["26/11/2026", "26-11-2026", "26.11.2026", "26 11 2026", "26112026", " 26/11/2026 "]) {
      expect(parseDate(t), t).toEqual(d(2026, 11, 26));
    }
    expect(parseDate("1/2/2026")).toEqual(d(2026, 2, 1));
    for (const t of ["31/02/2026", "0/1/2026", "1/13/2026", "26/11/26", "abc", ""]) expect(parseDate(t), t).toBeNull();
  });

  it("parses typed times", () => {
    expect(parseTime("7:30")).toBe("07:30");
    expect(parseTime("07:30")).toBe("07:30");
    expect(parseTime("0730")).toBe("07:30");
    expect(parseTime("7h30")).toBe("07:30");
    expect(parseTime("7g30")).toBe("07:30");
    expect(parseTime("7")).toBe("07:00");
    expect(parseTime("23:59")).toBe("23:59");
    for (const t of ["24:00", "7:60", "x", ""]) expect(parseTime(t), t).toBeNull();
  });

  it("numbers weeks by ISO 8601", () => {
    expect(isoWeek(d(2026, 1, 1))).toEqual({ week: 1, year: 2026 });
    expect(isoWeek(d(2027, 1, 1))).toEqual({ week: 53, year: 2026 });
    expect(isoWeek(d(2026, 11, 26))).toEqual({ week: 48, year: 2026 });
  });

  it("lists time slots by step", () => {
    expect(timeSlots(30, "07:00", "08:30")).toEqual(["07:00", "07:30", "08:00", "08:30"]);
  });
});

describe("DatePicker", () => {
  it("a typed day commits on blur and is reformatted", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Ngày sinh" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Ngày sinh" });
    expect(input).toHaveAttribute("placeholder", "dd/mm/yyyy");
    await user.type(input, "1-2-2014");
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(d(2014, 2, 1));
    expect(input).toHaveValue("01/02/2014");
  });

  it("a typed non-date keeps the text and shows the error until fixed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Ngày sinh" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Ngày sinh" });
    await user.type(input, "31/02/2026{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(strings.vi.invalidDate);
    await user.clear(input);
    await user.type(input, "28/02/2026{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2026, 2, 28));
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("a day outside min / max cannot be typed", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Ngày thi" min={d(2026, 12, 1)} />);
    const input = screen.getByRole("textbox", { name: "Ngày thi" });
    await user.type(input, "30/11/2026{Enter}");
    expect(input).toHaveAccessibleDescription(strings.vi.dateUnavailable);
  });

  it("opens a Monday-first grid on the value's month; arrows move, Enter picks and closes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Ngày học" defaultValue={d(2026, 11, 26)} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Mở lịch" }));
    const grid = await screen.findByRole("grid", { name: "Tháng 11, 2026" });
    const heads = within(grid).getAllByRole("columnheader").map((h) => h.textContent);
    expect(heads).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
    const day = within(grid).getByRole("button", { name: "Thứ Năm, ngày 26 tháng 11 năm 2026" });
    await waitFor(() => expect(day).toHaveFocus());
    expect(day.closest("[role=gridcell]")).toHaveAttribute("aria-selected", "true");
    expect(day).toHaveAttribute("aria-current", "date");
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(within(grid).getByRole("button", { name: "Thứ Sáu, ngày 4 tháng 12 năm 2026" })).toHaveFocus();
    expect(screen.getByRole("grid", { name: "Tháng 12, 2026" })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2026, 12, 4));
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Ngày học" })).toHaveValue("04/12/2026");
  });

  it("PageUp / PageDown move a month, Shift a year; Home / End the week", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Ngày" defaultValue={d(2026, 1, 31)} />);
    await user.click(screen.getByRole("button", { name: "Mở lịch" }));
    const start = await screen.findByRole("button", { name: /ngày 31 tháng 1 năm 2026/ });
    await waitFor(() => expect(start).toHaveFocus());
    await user.keyboard("{PageDown}");
    expect(screen.getByRole("button", { name: /ngày 28 tháng 2 năm 2026/ })).toHaveFocus();
    await user.keyboard("{Shift>}{PageUp}{/Shift}");
    expect(screen.getByRole("button", { name: /ngày 28 tháng 2 năm 2025/ })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: /^Chủ Nhật, ngày 2 tháng 3 năm 2025/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: /^Thứ Hai, ngày 24 tháng 2 năm 2025/ })).toHaveFocus();
  });

  it("disabled days cannot be picked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="Ngày"
        defaultValue={d(2026, 11, 26)}
        isDateDisabled={(x) => x.getDay() === 0}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Mở lịch" }));
    const sunday = await screen.findByRole("button", { name: /^Chủ Nhật, ngày 29 tháng 11/ });
    expect(sunday).toHaveAttribute("aria-disabled", "true");
    await user.click(sunday);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("the header title steps up to months; picking a month returns to its days", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Ngày" defaultValue={d(2026, 11, 26)} />);
    await user.click(screen.getByRole("button", { name: "Mở lịch" }));
    await user.click(await screen.findByRole("button", { name: "Tháng 11, 2026, Chọn tháng" }));
    await user.click(screen.getByRole("button", { name: "Tháng 3, 2026" }));
    expect(screen.getByRole("grid", { name: "Tháng 3, 2026" })).toBeInTheDocument();
  });

  it("week, month, quarter and year values are normalised to the start of the unit", async () => {
    const user = userEvent.setup();
    const onWeek = vi.fn();
    const { unmount } = render(<DatePicker label="Tuần" type="week" onValueChange={onWeek} />);
    const trigger = screen.getByRole("button", { name: "Tuần" });
    expect(trigger).toHaveTextContent("dd/mm/yyyy");
    await user.click(trigger);
    expect(await screen.findByRole("columnheader", { name: "Tuần" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Thứ Năm, ngày 26 tháng 11 năm 2026/ }));
    expect(onWeek).toHaveBeenLastCalledWith(d(2026, 11, 23));
    expect(screen.getByRole("button", { name: "Tuần" })).toHaveTextContent("Tuần 48, 2026");
    unmount();

    const onMonth = vi.fn();
    const m = render(<DatePicker label="Tháng" type="month" onValueChange={onMonth} />);
    await user.click(screen.getByRole("button", { name: "Tháng" }));
    await user.click(await screen.findByRole("button", { name: "Tháng 3, 2026" }));
    expect(onMonth).toHaveBeenLastCalledWith(d(2026, 3, 1));
    expect(screen.getByRole("button", { name: "Tháng" })).toHaveTextContent("03/2026");
    m.unmount();

    const onQuarter = vi.fn();
    const q = render(<DatePicker label="Quý" type="quarter" onValueChange={onQuarter} />);
    await user.click(screen.getByRole("button", { name: "Quý" }));
    await user.click(await screen.findByRole("button", { name: "Quý 3/2026" }));
    expect(onQuarter).toHaveBeenLastCalledWith(d(2026, 7, 1));
    q.unmount();

    const onYear = vi.fn();
    render(<DatePicker label="Năm học" type="year" onValueChange={onYear} />);
    await user.click(screen.getByRole("button", { name: "Năm học" }));
    await user.click(await screen.findByRole("button", { name: "2027" }));
    expect(onYear).toHaveBeenLastCalledWith(d(2027, 1, 1));
  });

  it("presets pick from today", async () => {
    vi.setSystemTime(new Date(2026, 10, 26, 10));
    const onValueChange = vi.fn();
    render(<DatePicker label="Ngày" presets={["today", "yesterday"]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Mở lịch" }));
    const group = await screen.findByRole("group", { name: "Chọn nhanh" });
    fireEvent.click(within(group).getByRole("button", { name: "Hôm qua" }));
    expect(onValueChange).toHaveBeenLastCalledWith(d(2026, 11, 25));
  });

  it("clears to null", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Ngày" defaultValue={d(2026, 11, 26)} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Xoá nội dung" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("textbox", { name: "Ngày" })).toHaveValue("");
  });

  it("submits yyyy-mm-dd under name; disabled does not open", () => {
    const { container } = render(<DatePicker label="Ngày" name="dob" defaultValue={d(2014, 2, 1)} disabled />);
    expect(container.querySelector('input[type=hidden][name="dob"]')).toHaveValue("2014-02-01");
    expect(screen.getByRole("button", { name: "Mở lịch" })).toBeDisabled();
  });

  it("follows the theme locale", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <DatePicker label="Day" defaultValue={d(2026, 11, 26)} />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(await screen.findByRole("grid", { name: "November 2026" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thursday, November 26, 2026" })).toBeInTheDocument();
  });
});

describe("DateRangePicker", () => {
  it("two clicks pick a range in either order; the band covers the days between", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Thời gian" defaultValue={[null, null]} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Thời gian" }));
    await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 11 năm 2026/ }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /ngày 10 tháng 11 năm 2026/ }));
    expect(onValueChange).toHaveBeenLastCalledWith([d(2026, 11, 10), d(2026, 11, 20)]);
    const field = screen.getByRole("button", { name: "Thời gian" });
    expect(field).toHaveTextContent("10/11/2026 – 20/11/2026");
    await user.click(field);
    const between = await screen.findByRole("button", { name: /ngày 15 tháng 11 năm 2026/ });
    expect(between.closest("[role=gridcell]")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: /ngày 21 tháng 11 năm 2026/ }).closest("[role=gridcell]")).not.toHaveAttribute("aria-selected");
  });

  it("range presets resolve against today", async () => {
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Thời gian" presets={["last7Days", "thisMonth"]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Thời gian" }));
    fireEvent.click(await screen.findByRole("button", { name: "7 ngày qua" }));
    expect(onValueChange).toHaveBeenLastCalledWith([d(2026, 11, 20), d(2026, 11, 26)]);
    fireEvent.click(screen.getByRole("button", { name: "Thời gian" }));
    fireEvent.click(await screen.findByRole("button", { name: "Tháng này" }));
    expect(onValueChange).toHaveBeenLastCalledWith([d(2026, 11, 1), d(2026, 11, 26)]);
  });
});

describe("TimePicker", () => {
  it("types any minute, commits HH:mm, rejects non-times", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimePicker label="Giờ vào lớp" onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox", { name: "Giờ vào lớp" });
    await user.type(input, "7h05{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("07:05");
    expect(input).toHaveValue("07:05");
    await user.clear(input);
    await user.type(input, "25:00{Enter}");
    expect(input).toHaveAccessibleDescription(strings.vi.invalidTime);
  });

  it("↓ opens the slot list at the value; arrows and Enter pick; focus stays in the input", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimePicker label="Giờ" defaultValue="07:30" step={30} min="07:00" max="09:00" onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox", { name: "Giờ" });
    await user.click(input);
    await user.keyboard("{ArrowDown}");
    const list = await screen.findByRole("listbox");
    expect(within(list).getAllByRole("option").map((o) => o.textContent)).toEqual(["07:00", "07:30", "08:00", "08:30", "09:00"]);
    expect(within(list).getByRole("option", { name: "07:30" })).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", within(list).getByRole("option", { name: "07:30" }).id);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("08:00");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("the clock button opens the list; a click picks", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimePicker label="Giờ" step={60} min="07:00" max="10:00" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Chọn giờ" }));
    await user.click(await screen.findByRole("option", { name: "09:00" }));
    expect(onValueChange).toHaveBeenLastCalledWith("09:00");
  });
});

describe("TimeRangePicker", () => {
  it("is one labelled group; the end list starts after the start; end before start is an error", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeRangePicker label="Ca học" step={60} min="07:00" max="11:00" defaultValue={["08:00", null]} onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "Ca học" });
    const end = within(group).getByRole("combobox", { name: "Ca học, đến" });
    await user.click(end);
    await user.keyboard("{ArrowDown}");
    expect(within(await screen.findByRole("listbox")).getAllByRole("option").map((o) => o.textContent)).toEqual(["09:00", "10:00", "11:00"]);
    await user.keyboard("{Escape}");
    await user.type(end, "07:30{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["08:00", "07:30"]);
    expect(group).toHaveAccessibleDescription(strings.vi.invalidTime);
  });
});

describe("Calendar", () => {
  const events = [
    { id: "1", date: d(2026, 11, 26), title: "Toán", tone: "accent" as const },
    { id: "2", date: d(2026, 11, 26), title: "Ngữ văn", tone: "success" as const },
    { id: "3", date: d(2026, 11, 26), title: "Tiếng Anh" },
    { id: "4", date: d(2026, 11, 26), title: "Lịch sử", tone: "warning" as const },
    { id: "5", date: d(2026, 12, 3), title: "Kiểm tra" },
  ];

  it("shows the month's events, '+n nữa' past maxEvents, and counts them in the day's name", () => {
    render(<Calendar events={events} defaultMonth={d(2026, 11, 1)} />);
    const grid = screen.getByRole("grid", { name: "Tháng 11, 2026" });
    expect(within(grid).getByText("Toán")).toBeInTheDocument();
    expect(within(grid).queryByText("Lịch sử")).toBeNull();
    expect(within(grid).getByText("+1 nữa")).toBeInTheDocument();
    expect(within(grid).getByRole("button", { name: "Thứ Năm, ngày 26 tháng 11 năm 2026, 4 sự kiện" })).toBeInTheDocument();
  });

  it("arrows change the month; picking a day lists its events as buttons when clickable", async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn();
    const onEventClick = vi.fn();
    render(<Calendar events={events} defaultMonth={d(2026, 11, 1)} onMonthChange={onMonthChange} onEventClick={onEventClick} />);
    await user.click(screen.getByRole("button", { name: /ngày 26 tháng 11 năm 2026/ }));
    const day = screen.getByRole("region", { name: "Thứ Năm, ngày 26 tháng 11 năm 2026" });
    await user.click(within(day).getByRole("button", { name: "Lịch sử" }));
    expect(onEventClick).toHaveBeenCalledWith(events[3]);
    await user.click(screen.getByRole("button", { name: "Tháng sau" }));
    expect(onMonthChange).toHaveBeenLastCalledWith(d(2026, 12, 1));
    expect(screen.getByRole("grid", { name: "Tháng 12, 2026" })).toBeInTheDocument();
  });

  it("year view shows month tiles with counts; a tile opens that month", async () => {
    const user = userEvent.setup();
    render(<Calendar events={events} defaultMonth={d(2026, 11, 1)} />);
    await user.click(screen.getByRole("radio", { name: "Năm" }));
    const tile = screen.getByRole("button", { name: "Tháng 11, 2026" });
    expect(tile).toHaveTextContent("4 sự kiện");
    await user.click(screen.getByRole("button", { name: "Tháng 12, 2026" }));
    expect(screen.getByRole("grid", { name: "Tháng 12, 2026" })).toBeInTheDocument();
  });

  it("'Hôm nay' returns to this month", async () => {
    render(<Calendar defaultMonth={d(2025, 1, 1)} />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Hôm nay" }));
    });
    expect(screen.getByRole("grid", { name: "Tháng 11, 2026" })).toBeInTheDocument();
  });
});

describe("pickers in a Form", () => {
  it("FormField binds a DatePicker: required error on submit, then the picked Date is submitted", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(
      <Form initialValues={{ day: null }} onFinish={onFinish}>
        <FormField name="day" required>
          <DatePicker label="Ngày thi" />
        </FormField>
        <button type="submit">Lưu</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onFinish).not.toHaveBeenCalled();
    const input = screen.getByRole("textbox", { name: /Ngày thi/ });
    expect(input).toHaveAttribute("aria-invalid", "true");
    await user.type(input, "01/12/2026{Enter}");
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onFinish).toHaveBeenCalledWith({ day: d(2026, 12, 1) });
  });
});
