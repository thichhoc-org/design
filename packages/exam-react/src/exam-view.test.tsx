import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProvider } from "@thichhoc-org/ui";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import example from "../../exam/examples/toan-12-giua-ki-1.json";
import { ExamView, type ExamViewProps } from "./exam-view.js";
import type { Answer, Answers, Exam } from "./logic/types.js";

const exam = example as Exam;

/** An app around the view: owns the answers like a real one would. */
function Harness({
  initial = {},
  onAnswerSpy,
  ...props
}: Partial<ExamViewProps> & { initial?: Answers; onAnswerSpy?: (k: string, a: Answer | null) => void }) {
  const [answers, setAnswers] = useState<Answers>(initial);
  return (
    <AppProvider>
      <ExamView
        exam={exam}
        mode="exam"
        answers={answers}
        onAnswer={(k, a) => {
          onAnswerSpy?.(k, a);
          setAnswers((prev) => {
            const next = { ...prev };
            if (a === null) delete next[k];
            else next[k] = a;
            return next;
          });
        }}
        {...props}
      />
    </AppProvider>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("MCQ", () => {
  it("choices are named with the question number; letter keys and arrows choose", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness onAnswerSpy={spy} />);
    const group = screen.getByRole("radiogroup", { name: "Câu 1" });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(4);
    expect(radios[1]).toHaveAccessibleName(/^Câu 1, phương án B/);
    expect(radios.every((r) => r.getAttribute("aria-checked") === "false")).toBe(true);

    radios[0]!.focus();
    await user.keyboard("c");
    expect(spy).toHaveBeenLastCalledWith("1-1", "C");
    expect(radios[2]).toBeChecked();
    expect(radios[2]).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(spy).toHaveBeenLastCalledWith("1-1", "D");
    expect(radios[3]).toBeChecked();

    await user.keyboard("b");
    expect(radios[1]).toBeChecked();
    await user.keyboard("z");
    expect(radios[1]).toBeChecked();
  });

  it("a click on the row chooses it", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const radio = screen.getByRole("radio", { name: /^Câu 3, phương án A/ });
    await user.click(radio);
    expect(radio).toBeChecked();
  });
});

describe("true/false", () => {
  it("statements start empty and are answered one by one", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness onAnswerSpy={spy} />);
    const a = screen.getByRole("radiogroup", { name: "Câu 5, ý a" });
    expect(within(a).getByRole("radio", { name: "Đúng" })).not.toBeChecked();
    expect(within(a).getByRole("radio", { name: "Sai" })).not.toBeChecked();
    await user.click(within(a).getByRole("radio", { name: "Đúng" }));
    expect(spy).toHaveBeenLastCalledWith("2-5", { a: true });
    const c = screen.getByRole("radiogroup", { name: "Câu 5, ý c" });
    await user.click(within(c).getByRole("radio", { name: "Sai" }));
    expect(spy).toHaveBeenLastCalledWith("2-5", { a: true, c: false });
    // Partly answered: still "trả lời chưa đủ" in the navigator.
    expect(screen.getByRole("button", { name: "Câu 5, trả lời chưa đủ" })).toBeInTheDocument();
  });
});

describe("short answer", () => {
  it("validates against answerFormat and clears to null", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness onAnswerSpy={spy} />);
    const field = screen.getByRole("textbox", { name: "Câu 6, câu trả lời" });
    expect(field).toHaveAttribute("inputmode", "decimal");
    await user.type(field, "1/2");
    expect(screen.getByText("Chỉ dùng chữ số, dấu trừ (-) và dấu phẩy (,).")).toBeInTheDocument();
    await user.clear(field);
    expect(spy).toHaveBeenLastCalledWith("3-6", null);
    await user.type(field, "12,75");
    expect(screen.getByText("Tối đa 4 ký tự.")).toBeInTheDocument();
    await user.clear(field);
    await user.type(field, "2,5");
    await user.click(screen.getByRole("button", { name: "Đổi dấu" }));
    expect(field).toHaveValue("-2,5");
  });
});

describe("navigator, flags and submit", () => {
  it("navigates, flags and shows the counts in the submit dialog", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness initial={{ "1-1": "B" }} onSubmit={onSubmit} />);
    expect(screen.getByText("Đã làm 1/7 câu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Câu 1, đã trả lời" })).toHaveAttribute("aria-current", "true");

    await user.click(screen.getByRole("button", { name: "Câu 4, chưa trả lời" }));
    expect(screen.getByRole("button", { name: "Câu 4, chưa trả lời" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("heading", { name: "Câu 4." })).toHaveFocus();

    const flag = screen.getByRole("button", { name: "Câu 4, đánh dấu để xem lại" });
    expect(flag).toHaveAttribute("aria-pressed", "false");
    await user.click(flag);
    expect(flag).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Câu 4, chưa trả lời, đã đánh dấu" })).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Nộp bài" })[0]!);
    const dialog = await screen.findByRole("dialog", { name: "Nộp bài?" });
    expect(dialog).toHaveTextContent("Còn 6 câu chưa trả lời.");
    expect(dialog).toHaveTextContent("1 câu đang đánh dấu để xem lại.");
    await user.click(within(dialog).getByRole("button", { name: "Nộp bài" }));
    expect(onSubmit).toHaveBeenCalledWith({ reason: "manual" });
  });
});

describe("timer", () => {
  it("warns at 10 and 1 minutes, then locks and submits on time up", () => {
    vi.useFakeTimers();
    const min = 60_000;
    let clock = 0;
    const onTimeWarning = vi.fn();
    const onSubmit = vi.fn();
    render(<Harness startedAt={0} now={() => clock} onTimeWarning={onTimeWarning} onSubmit={onSubmit} />);
    const timer = screen.getByRole("timer", { name: "Thời gian còn lại" });
    expect(timer).toHaveTextContent("1:30:00");

    const advance = (to: number) => {
      clock = to;
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    };
    advance(80 * min - 1000);
    expect(onTimeWarning).not.toHaveBeenCalled();
    advance(80 * min);
    expect(onTimeWarning).toHaveBeenLastCalledWith(10);
    expect(screen.getByRole("status", { name: "" })).toBeDefined();
    expect(screen.getByText("Còn 10 phút")).toBeInTheDocument();
    advance(89 * min + 30_000);
    expect(onTimeWarning).toHaveBeenLastCalledWith(1);
    expect(onTimeWarning).toHaveBeenCalledTimes(2);
    expect(timer).toHaveTextContent("0:30");
    expect(screen.getAllByText("Còn 1 phút").length).toBeGreaterThan(0);

    advance(90 * min);
    expect(onSubmit).toHaveBeenCalledWith({ reason: "timeout" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    advance(91 * min);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Nộp bài" })).not.toBeInTheDocument();
  });

  it("onTimeUp replaces the automatic submit", () => {
    vi.useFakeTimers();
    const onTimeUp = vi.fn();
    const onSubmit = vi.fn();
    render(<Harness startedAt={0} now={() => 90 * 60_000} onTimeUp={onTimeUp} onSubmit={onSubmit} />);
    expect(onTimeUp).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("practice", () => {
  it("Kiểm tra reveals the marks for that question and locks it; the solution toggles", async () => {
    const user = userEvent.setup();
    const onCheck = vi.fn();
    render(<Harness mode="practice" initial={{ "1-1": "A" }} onCheck={onCheck} />);
    const card = screen.getByRole("article", { name: "Câu 1." });
    await user.click(within(card).getByRole("button", { name: "Kiểm tra" }));
    expect(onCheck).toHaveBeenCalledWith("1-1");
    expect(within(card).getByText("Bạn chọn")).toBeInTheDocument();
    expect(within(card).getByText("Đáp án")).toBeInTheDocument();
    expect(within(card).getByRole("radio", { name: /phương án A/ })).toHaveAccessibleDescription(/Sai/);
    expect(within(card).getByText("0/0,25 điểm")).toBeInTheDocument();

    const toggle = within(card).getByRole("button", { name: "Xem lời giải" });
    await user.click(toggle);
    expect(within(card).getByRole("region", { name: "Lời giải" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Ẩn lời giải" })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("review", () => {
  const answers: Answers = { "1-1": "B", "1-2": "C", "2-5": { a: true, b: true, c: true, d: true }, "3-6": "4.0" };

  it("shows the score per part, marks and the Câu sai filter", async () => {
    const user = userEvent.setup();
    render(<Harness mode="review" initial={answers} />);
    const summary = screen.getByRole("region", { name: "Điểm" });
    expect(summary).toHaveTextContent("1,25 / 2,5");
    expect(within(summary).getAllByRole("row")[1]).toHaveTextContent("0,5/1 điểm");
    expect(screen.getByText("Đúng 3/4 ý", { exact: false })).toBeInTheDocument();
    // Read-only answers, solutions open.
    await user.click(screen.getByRole("radio", { name: /^Câu 1, phương án C/ }));
    expect(screen.getByRole("radio", { name: /^Câu 1, phương án B/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /^Câu 1, phương án B/ })).toHaveAccessibleDescription(/Đáp án.*Bạn chọn/);
    expect(screen.getAllByRole("region", { name: "Lời giải" }).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("radio", { name: "Câu sai (4)" }));
    const titles = screen
      .getAllByRole("article")
      .map((a) => a.getAttribute("aria-labelledby") && a.querySelector("h3")?.textContent);
    expect(titles).toEqual(["Câu 2.", "Câu 3.", "Câu 4.", "Câu 5."]);
    expect(screen.getByRole("button", { name: "Câu 2, Sai" })).toBeInTheDocument();
  });
});

describe("markdown safety", () => {
  it("escapes raw HTML and drops unsafe URLs", () => {
    const evil: Exam = {
      version: 1,
      title: "T",
      subject: "Toán",
      parts: [
        {
          label: "PHẦN I",
          questions: [
            {
              n: 1,
              type: "mcq",
              stem: '<img src=x onerror="alert(1)"> [bấm](javascript:alert(1)) $\\href{javascript:alert(1)}{x}$',
              choices: [
                { key: "A", text: "<b>a</b>" },
                { key: "B", text: "$x^2$" },
              ],
            },
          ],
        },
      ],
    };
    const { container } = render(<ExamView exam={evil} mode="exam" answers={{}} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.querySelector("math")).not.toBeNull();
  });
});
