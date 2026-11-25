import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Accordion,
  AvatarGroup,
  Button,
  Card,
  Countdown,
  CountBadge,
  countText,
  DescriptionList,
  EmptyState,
  formatCountdown,
  List,
  ListRow,
  Statistic,
  strings,
  Tabs,
  Tag,
  ThemeProvider,
  Timeline,
} from "./index.js";

describe("CountBadge", () => {
  it("caps at max with a +, and is read after the anchor", () => {
    expect(countText(120)).toBe("99+");
    expect(countText(12, 9)).toBe("9+");
    render(
      <CountBadge count={120}>
        <svg data-testid="bell" />
      </CountBadge>,
    );
    const pill = document.querySelector("[data-count-badge]")!;
    expect(pill).toHaveTextContent("99+");
    expect(pill).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("99+ mới")).toHaveClass("sr-only");
  });

  it("hides at zero unless showZero; a dot reads the dot label; label overrides", () => {
    const { rerender } = render(<CountBadge count={0} />);
    expect(document.querySelector("[data-count-badge]")).toBeNull();
    rerender(<CountBadge count={0} showZero />);
    expect(document.querySelector("[data-count-badge]")).toHaveTextContent("0");
    rerender(
      <CountBadge dot>
        <span>Tin</span>
      </CountBadge>,
    );
    expect(screen.getByText("Có mục mới")).toBeInTheDocument();
    rerender(<CountBadge count={3} label="3 thông báo mới" />);
    expect(screen.getByText("3 thông báo mới")).toBeInTheDocument();
  });
});

describe("Tag", () => {
  it("closable: the close button is named after the tag", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Tag onClose={onClose}>Hình học</Tag>);
    await user.click(screen.getByRole("button", { name: "Bỏ Hình học" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("checkable: a toggle button that shows a check when on", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tag defaultChecked={false} onCheckedChange={onChange}>Miễn phí</Tag>);
    const tag = screen.getByRole("button", { name: "Miễn phí" });
    expect(tag).toHaveAttribute("aria-pressed", "false");
    await user.click(tag);
    expect(tag).toHaveAttribute("aria-pressed", "true");
    expect(onChange).toHaveBeenCalledWith(true);
    expect(tag.querySelector("svg")).not.toBeNull();
  });

  it("a static tag is not a control", () => {
    render(<Tag tone="accent">Lớp 6</Tag>);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Lớp 6").parentElement).toHaveClass("bg-accent-soft", "rounded-pill");
  });
});

describe("Card sections", () => {
  it("keeps the v0.1 card when no section is given", () => {
    render(<Card>Tĩnh</Card>);
    expect(screen.getByText("Tĩnh")).toHaveClass("p-4");
  });

  it("title, extra, cover, tabs, actions", async () => {
    const user = userEvent.setup();
    render(
      <Card
        title="Toán lớp 6"
        extra={<a href="/toan">Xem</a>}
        cover={<img alt="" src="data:," />}
        tabs={<Tabs label="Phần" items={[{ value: "a", label: "Bài", content: "Danh sách bài" }, { value: "b", label: "Điểm", content: "Bảng điểm" }]} />}
        actions={<Button size="sm">Học tiếp</Button>}
      >
        Thân thẻ
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Toán lớp 6" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Điểm" }));
    expect(screen.getByText("Bảng điểm")).toBeVisible();
    expect(screen.getByRole("button", { name: "Học tiếp" }).parentElement).toHaveClass("border-t");
  });

  it("loading replaces the body with a busy skeleton", () => {
    render(<Card title="Đang tải" loading>Ẩn</Card>);
    expect(screen.queryByText("Ẩn")).toBeNull();
    expect(document.querySelector("[aria-busy]")).not.toBeNull();
  });
});

describe("AvatarGroup", () => {
  it("shows max avatars and counts the rest", () => {
    const people = ["An", "Bình", "Chi", "Dũng", "Giang", "Hà", "Khánh"].map((name) => ({ name }));
    render(<AvatarGroup items={people} max={4} label="Thành viên lớp" />);
    const group = screen.getByRole("group", { name: "Thành viên lớp" });
    expect(within(group).getAllByRole("img")).toHaveLength(5);
    expect(within(group).getByRole("img", { name: "3 người khác" })).toHaveTextContent("+3");
  });
});

describe("Accordion", () => {
  const items = [
    { value: "fee", title: "Học phí gồm những gì?", content: "Toàn bộ bài học." },
    { value: "refund", title: "Hoàn tiền thế nào?", content: "Trong 7 ngày." },
  ];

  it("single: opening one closes the other", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Accordion items={items} defaultValue={["fee"]} onValueChange={onChange} />);
    const fee = screen.getByRole("button", { name: "Học phí gồm những gì?" });
    const refund = screen.getByRole("button", { name: "Hoàn tiền thế nào?" });
    expect(fee).toHaveAttribute("aria-expanded", "true");
    await user.click(refund);
    expect(refund).toHaveAttribute("aria-expanded", "true");
    expect(fee).toHaveAttribute("aria-expanded", "false");
    expect(onChange).toHaveBeenLastCalledWith(["refund"]);
    expect(screen.getByRole("heading", { level: 3, name: "Hoàn tiền thế nào?" })).toBeInTheDocument();
  });

  it("multiple: both stay open", async () => {
    const user = userEvent.setup();
    render(<Accordion items={items} multiple />);
    await user.click(screen.getByRole("button", { name: "Học phí gồm những gì?" }));
    await user.click(screen.getByRole("button", { name: "Hoàn tiền thế nào?" }));
    expect(screen.getAllByRole("button").every((b) => b.getAttribute("aria-expanded") === "true")).toBe(true);
  });
});

describe("DescriptionList", () => {
  it("is a dl of dt/dd pairs with per-breakpoint columns", () => {
    render(
      <DescriptionList
        title="Học sinh"
        columns={{ base: 1, md: 2 }}
        items={[
          { label: "Họ tên", value: "Nguyễn Lan Anh" },
          { label: "Địa chỉ", value: "12 Lê Lợi, Huế", span: 2 },
        ]}
      />,
    );
    const dl = document.querySelector("dl")!;
    expect(dl.style.getPropertyValue("--th-c-base")).toBe("1");
    expect(dl.style.getPropertyValue("--th-c-sm")).toBe("1");
    expect(dl.style.getPropertyValue("--th-c-lg")).toBe("2");
    expect(screen.getByText("Họ tên").tagName).toBe("DT");
    expect(screen.getByText("Nguyễn Lan Anh").tagName).toBe("DD");
    expect((screen.getByText("Địa chỉ").parentElement as HTMLElement).style.gridColumn).toContain("span min(2");
  });
});

describe("List", () => {
  it("renders items as list items with header and footer", () => {
    render(
      <List
        label="Bài học"
        header="Chương 1"
        footer="3 bài"
        items={["Phân số", "Số thập phân", "Tỉ số"]}
        renderItem={(title) => <ListRow title={title} description="Mười phút." meta={<Tag>Mới</Tag>} />}
      />,
    );
    const list = screen.getByRole("list", { name: "Bài học" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Chương 1")).toBeInTheDocument();
    expect(screen.getAllByText("Mười phút.")).toHaveLength(3);
  });

  it("empty shows the default empty state; loading is busy", () => {
    const { rerender } = render(<List items={[]} renderItem={() => null} />);
    expect(screen.getByRole("heading", { name: "Chưa có dữ liệu" })).toBeInTheDocument();
    rerender(<List items={[]} loading renderItem={() => null} />);
    expect(screen.getByRole("list")).toHaveAttribute("aria-busy", "true");
  });

  it("load more calls back until hasMore is false; pagination slot renders", async () => {
    const user = userEvent.setup();
    const more = vi.fn();
    const { rerender } = render(<List items={[1]} renderItem={(n) => n} onLoadMore={more} pagination={<nav>Trang</nav>} />);
    await user.click(screen.getByRole("button", { name: "Tải thêm" }));
    expect(more).toHaveBeenCalledOnce();
    expect(screen.getByText("Trang")).toBeInTheDocument();
    rerender(<List items={[1]} renderItem={(n) => n} onLoadMore={more} hasMore={false} />);
    expect(screen.queryByRole("button", { name: "Tải thêm" })).toBeNull();
  });
});

describe("Statistic", () => {
  it("formats for the locale and says the delta in words", () => {
    render(<Statistic label="Học sinh" value={1248} delta={12.5} deltaSuffix="%" deltaLabel="so với tháng trước" />);
    expect(screen.getByText("1.248")).toBeInTheDocument();
    expect(screen.getByText(/Tăng 12,5%/)).toHaveClass("text-success");
  });

  it("positive=down makes a rise bad; zero is 'Không đổi'; English", () => {
    const { rerender } = render(<Statistic label="Bài nộp trễ" value={4} delta={2} positive="down" />);
    expect(screen.getByText(/Tăng 2/)).toHaveClass("text-danger");
    rerender(<Statistic label="Bài nộp trễ" value={4} delta={0} />);
    expect(screen.getByText("Không đổi")).toHaveClass("text-ink-soft");
    rerender(
      <ThemeProvider locale="en" scoped>
        <Statistic label="Students" value={1248.5} decimals={1} delta={-3} />
      </ThemeProvider>,
    );
    expect(screen.getByText("1,248.5")).toBeInTheDocument();
    expect(screen.getByText(/Down 3/)).toBeInTheDocument();
  });
});

describe("Countdown", () => {
  afterEach(() => vi.useRealTimers());

  it("formats days and clock", () => {
    expect(formatCountdown(3_723_000, strings.vi)).toBe("01:02:03");
    expect(formatCountdown(2 * 86_400_000 + 5000, strings.vi)).toBe("2 ngày 00:00:05");
    expect(formatCountdown(-5, strings.vi)).toBe("00:00:00");
  });

  it("ticks every second and finishes once", () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<Countdown label="Còn lại" target={Date.now() + 2000} onFinish={onFinish} />);
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:02");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:01");
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:00");
    expect(onFinish).toHaveBeenCalledOnce();
  });
});

describe("Timeline", () => {
  it("an ordered list; pending adds a status item", () => {
    render(
      <Timeline
        label="Lịch sử bài nộp"
        mode="alternate"
        pending
        items={[
          { time: "08:30", title: "Nộp bài tập 3", content: "Trễ 10 phút.", tone: "warning" },
          { time: "10:00", title: "Đã chấm điểm", tone: "success" },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Lịch sử bài nộp" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem").length + 1).toBe(3);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tiếp diễn");
  });
});

describe("EmptyState illustration", () => {
  it("draws the brand illustration, hidden from screen readers", () => {
    const { container } = render(<EmptyState illustration="search" title="Không tìm thấy" />);
    const art = container.querySelector("span[aria-hidden] > svg");
    expect(art).not.toBeNull();
    expect(container.innerHTML).toContain("var(--accent-soft)");
  });
});
