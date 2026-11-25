import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Anchor,
  AppShell,
  BackToTop,
  BottomNav,
  Breadcrumb,
  Button,
  DropdownMenu,
  FloatButton,
  FloatButtonGroup,
  formatString,
  NavMenu,
  pageItems,
  PageHeader,
  Pagination,
  Steps,
  Tabs,
  ThemeProvider,
} from "./index.js";

const icon = <svg data-testid="icon" />;

afterEach(() => vi.restoreAllMocks());

describe("formatString", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(formatString("Trang {page} / {count}", { page: 3, count: 12 })).toBe("Trang 3 / 12");
    expect(formatString("{a} {b}", { a: 1 })).toBe("1 {b}");
  });
});

describe("BottomNav", () => {
  it("names the bar, marks the current item and reads badges", () => {
    render(
      <BottomNav
        fixed={false}
        items={[
          { label: "Trang chủ", icon, href: "/", current: true },
          { label: "Thông báo", icon, href: "/tb", badge: 120 },
          { label: "Lớp học", icon, onClick: () => {}, dot: true },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Điều hướng chính" });
    expect(nav).not.toHaveClass("fixed");
    expect(nav).not.toHaveAttribute("data-th-bottom-bar");
    expect(within(nav).getByRole("link", { name: "Trang chủ" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Thông báo, 99+ mới" })).toBeInTheDocument();
    expect(within(nav).getByText("99+")).toHaveAttribute("aria-hidden", "true");
    expect(within(nav).getByRole("button", { name: "Lớp học, Có mục mới" })).toBeInTheDocument();
  });

  it("is AppShell's phone bar, and AppShell's side nav is a NavMenu", () => {
    render(
      <AppShell nav={[{ label: "Trang chủ", icon, href: "/", current: true, badge: 2 }]}>
        <p>x</p>
      </AppShell>,
    );
    const navs = screen.getAllByRole("navigation", { name: "Điều hướng chính" });
    expect(navs).toHaveLength(2);
    expect(navs[1]).toHaveClass("fixed", "lg:hidden");
    expect(screen.getAllByText("2")).toHaveLength(2);
    expect(navs[1]).toHaveAttribute("data-th-bottom-bar");
  });
});

describe("NavMenu", () => {
  const items = [
    { label: "Trang chủ", icon, href: "/" },
    {
      label: "Lớp học",
      icon,
      children: [
        { label: "Lớp 9A", href: "/lop/9a", current: true },
        { label: "Lớp 9B", href: "/lop/9b", badge: 3 },
      ],
    },
    { label: "Bài giảng", icon, href: "/bai", disabled: true },
  ];

  it("vertical: a parent toggles its sub-menu, open when a child is current", async () => {
    const user = userEvent.setup();
    render(<NavMenu items={items} label="Lớp" />);
    const parent = screen.getByRole("button", { name: "Lớp học" });
    expect(parent).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Lớp 9A" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Lớp 9B, 3 mới" })).toBeInTheDocument();
    await user.click(parent);
    expect(parent).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Lớp 9A" })).toBeNull();
    // a disabled leaf is a disabled button, not a link
    expect(screen.getByRole("button", { name: "Bài giảng" })).toBeDisabled();
  });

  it("collapsed: labels stay for screen readers; a parent opens a popup", async () => {
    const user = userEvent.setup();
    render(<NavMenu items={items} collapsed />);
    expect(screen.getByText("Trang chủ")).toHaveClass("sr-only");
    await user.click(screen.getByRole("button", { name: "Lớp học" }));
    const menu = await screen.findByRole("menu", { name: "Lớp học" });
    expect(within(menu).getByRole("menuitem", { name: "Lớp 9A" })).toHaveAttribute("aria-current", "page");
  });

  it("horizontal: a row; the current parent is underlined", () => {
    render(<NavMenu items={items} orientation="horizontal" />);
    const parent = screen.getByRole("button", { name: "Lớp học" });
    expect(parent).toHaveClass("text-accent", "after:bg-accent");
    expect(parent.closest("ul")).toHaveClass("overflow-x-auto");
  });
});

describe("DropdownMenu", () => {
  it("opens from its trigger with items, groups, dividers and danger items", async () => {
    const user = userEvent.setup();
    const rename = vi.fn();
    render(
      <DropdownMenu
        label="Thao tác"
        items={[
          { label: "Đổi tên", shortcut: "F2", onClick: rename },
          { type: "divider" },
          { type: "group", label: "Chia sẻ", items: [{ label: "Sao chép liên kết" }] },
          { label: "Lưu trữ", disabled: true },
          { label: "Xoá lớp", danger: true },
        ]}
      >
        <Button>Thêm</Button>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: "Thêm" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await user.click(trigger);
    const menu = await screen.findByRole("menu", { name: "Thao tác" });
    expect(within(menu).getByRole("separator")).toBeInTheDocument();
    expect(within(menu).getByRole("group", { name: "Chia sẻ" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Xoá lớp" })).toHaveClass("text-danger");
    expect(within(menu).getByRole("menuitem", { name: "Lưu trữ" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(menu).getByRole("menuitem", { name: "Đổi tên" }));
    expect(rename).toHaveBeenCalledOnce();
  });

  it("checked items are menuitemcheckbox", async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu items={[{ label: "10", checked: false }, { label: "20", checked: true }]}>
        <Button>Cỡ</Button>
      </DropdownMenu>,
    );
    await user.click(screen.getByRole("button", { name: "Cỡ" }));
    expect(await screen.findByRole("menuitemcheckbox", { name: "20" })).toHaveAttribute("aria-checked", "true");
  });

  it("context: opens on right-click of the area", async () => {
    render(
      <DropdownMenu openOn="context" items={[{ label: "Sao chép" }]}>
        <div>Vùng</div>
      </DropdownMenu>,
    );
    fireEvent.contextMenu(screen.getByText("Vùng"));
    expect(await screen.findByRole("menuitem", { name: "Sao chép" })).toBeInTheDocument();
  });
});

describe("Breadcrumb", () => {
  const items = [
    { label: "Trang chủ", href: "/" },
    { label: "Lớp học", href: "/lop" },
    { label: "Lớp 9A", href: "/lop/9a" },
    { label: "Toán" },
  ];

  it("is a named trail ending at the current page; fits in PageHeader's slot", () => {
    render(<PageHeader title="Toán" breadcrumb={<Breadcrumb items={items} collapse="never" />} />);
    const nav = screen.getByRole("navigation", { name: "Đường dẫn" });
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(within(nav).getByText("Toán")).toHaveAttribute("aria-current", "page");
    expect(within(nav).queryByRole("button")).toBeNull();
  });

  it("collapsed: earlier pages fold into a menu; the last two stay", async () => {
    const user = userEvent.setup();
    render(<Breadcrumb items={items} collapse="always" />);
    expect(screen.getByRole("link", { name: "Trang chủ" }).closest("li")).toHaveClass("hidden");
    expect(screen.getByRole("link", { name: "Lớp 9A" }).closest("li")).not.toHaveClass("hidden");
    await user.click(screen.getByRole("button", { name: "Hiện các trang trước" }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Trang chủ", "Lớp học"]);
  });

  it("auto: collapses by CSS below sm", () => {
    render(<Breadcrumb items={items} />);
    expect(screen.getByRole("link", { name: "Lớp học" }).closest("li")).toHaveClass("max-sm:hidden");
    expect(screen.getByRole("button", { name: "Hiện các trang trước" }).closest("li")).toHaveClass("sm:hidden");
  });
});

describe("Pagination", () => {
  it("pageItems keeps first, last and siblings in a fixed number of slots", () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageItems(5, 12)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 12]);
    expect(pageItems(3, 12)).toEqual([1, 2, 3, 4, 5, "ellipsis", 12]);
    expect(pageItems(11, 12)).toEqual([1, "ellipsis", 8, 9, 10, 11, 12]);
    expect(pageItems(6, 20, 2)).toEqual([1, "ellipsis", 4, 5, 6, 7, 8, "ellipsis", 20]);
  });

  it("pages: named buttons, the current one marked; prev disabled on the first page", async () => {
    const user = userEvent.setup();
    const go = vi.fn();
    render(<Pagination page={1} pageSize={20} total={230} onPageChange={go} showTotal />);
    const nav = screen.getByRole("navigation", { name: "Phân trang" });
    expect(within(nav).getByRole("button", { name: "Trang 1" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getAllByRole("button", { name: "Trang trước" })[0]).toBeDisabled();
    await user.click(within(nav).getByRole("button", { name: "Trang 12" }));
    await user.click(within(nav).getAllByRole("button", { name: "Trang sau" })[0]!);
    expect(go.mock.calls).toEqual([[12], [2]]);
    expect(within(nav).getByText("1–20 trên 230")).toBeInTheDocument();
    expect(within(nav).getByText("Trang 1 / 12")).toHaveClass("sr-only");
  });

  it("page size menu and jumper", async () => {
    const user = userEvent.setup();
    const go = vi.fn();
    const size = vi.fn();
    render(
      <Pagination page={2} pageSize={20} total={230} onPageChange={go} onPageSizeChange={size} showJumper variant="simple" />,
    );
    await user.click(screen.getByRole("button", { name: "Số mục mỗi trang: 20 / trang" }));
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "50 / trang" }));
    expect(size).toHaveBeenCalledWith(50);
    await user.type(screen.getByLabelText("Đến trang"), "99{Enter}");
    expect(go).toHaveBeenCalledWith(12);
  });

  it("loadMore: shows progress and loads the next page until all are shown", async () => {
    const user = userEvent.setup();
    const go = vi.fn();
    const { rerender } = render(<Pagination variant="loadMore" page={2} pageSize={20} total={50} onPageChange={go} />);
    expect(screen.getByText("Đã hiện 40 / 50")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tải thêm" }));
    expect(go).toHaveBeenCalledWith(3);
    rerender(<Pagination variant="loadMore" page={3} pageSize={20} total={50} onPageChange={go} />);
    expect(screen.queryByRole("button", { name: "Tải thêm" })).toBeNull();
  });
});

describe("Steps", () => {
  it("derives statuses from current, reads them, and can be clickable", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <Steps
        label="Đăng ký"
        current={1}
        status="error"
        onChange={change}
        items={[{ title: "Tài khoản" }, { title: "Hồ sơ" }, { title: "Thanh toán", disabled: true }]}
      />,
    );
    const list = screen.getByRole("list", { name: "Đăng ký" });
    const steps = within(list).getAllByRole("listitem");
    expect(steps[0]).toHaveTextContent("Tài khoản, Đã xong");
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[1]).toHaveTextContent("Hồ sơ, Có lỗi");
    expect(steps[2]).toHaveTextContent("Thanh toán, Chưa bắt đầu");
    expect(within(steps[2]!).queryByRole("button")).toBeNull();
    await user.click(within(steps[0]!).getByRole("button"));
    expect(change).toHaveBeenCalledWith(0);
  });

  it("follows the locale", () => {
    render(
      <ThemeProvider locale="en" scoped>
        <Steps items={[{ title: "A" }]} />
      </ThemeProvider>,
    );
    expect(screen.getByText(", In progress")).toBeInTheDocument();
  });
});

describe("Anchor", () => {
  it("highlights the section scrolled past and scrolls to a clicked one", async () => {
    const user = userEvent.setup();
    const tops: Record<string, number> = { a: -200, b: 40, c: 600 };
    for (const id of Object.keys(tops)) {
      const el = document.createElement("section");
      el.id = id;
      el.getBoundingClientRect = () => ({ top: tops[id] }) as DOMRect;
      document.body.append(el);
    }
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const change = vi.fn();
    render(
      <Anchor
        offset={64}
        onChange={change}
        items={[
          { href: "#a", label: "Giới thiệu" },
          { href: "#b", label: "Định luật", children: [{ href: "#c", label: "Công thức" }] },
        ]}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Mục lục" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Định luật" })).toHaveAttribute("aria-current", "location");
    expect(change).toHaveBeenCalledWith("#b");
    await user.click(screen.getByRole("link", { name: "Công thức" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 600 - 64, behavior: "smooth" });
    expect(window.location.hash).toBe("#c");
    expect(document.activeElement?.id).toBe("c");
    expect(screen.getByRole("link", { name: "Công thức" })).toHaveAttribute("aria-current", "location");
    for (const id of Object.keys(tops)) document.getElementById(id)?.remove();
  });
});

describe("Tabs (extended)", () => {
  const items = [
    { value: "a", label: "Bài 1", content: <input aria-label="Ghi chú 1" />, closable: true },
    { value: "b", label: "Bài 2", content: <p>Hai</p>, closable: true },
    { value: "c", label: "Bài 3", content: <p>Ba</p> },
  ];

  it("closable tabs close by button or Delete; onAdd shows a + button", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    const add = vi.fn();
    render(<Tabs items={items} variant="card" onClose={close} onAdd={add} label="Bài" />);
    expect(screen.getByRole("tab", { name: "Bài 1" })).toHaveAttribute("aria-keyshortcuts", "Delete");
    expect(screen.getByRole("tab", { name: "Bài 3" })).not.toHaveAttribute("aria-keyshortcuts");
    const closeB = screen.getByRole("button", { name: "Đóng Bài 2" });
    expect(closeB).toHaveAttribute("tabindex", "-1");
    await user.click(closeB);
    screen.getByRole("tab", { name: "Bài 1" }).focus();
    await user.keyboard("{Delete}");
    expect(close.mock.calls).toEqual([["b"], ["a"]]);
    await user.click(screen.getByRole("button", { name: "Thêm thẻ" }));
    expect(add).toHaveBeenCalledOnce();
    expect(screen.getByRole("tabpanel")).toHaveClass("border", "bg-paper-card");
  });

  it("panelMount: selected drops a left panel, visited keeps it, all mounts every one", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Tabs items={items} />);
    await user.click(screen.getByRole("tab", { name: "Bài 2" }));
    expect(screen.queryByLabelText("Ghi chú 1")).toBeNull();
    unmount();

    render(<Tabs items={items} panelMount="visited" />);
    await user.type(screen.getByLabelText("Ghi chú 1"), "nhớ");
    expect(screen.queryByText("Ba")).toBeNull();
    await user.click(screen.getByRole("tab", { name: "Bài 2" }));
    await user.click(screen.getByRole("tab", { name: "Bài 1" }));
    expect(screen.getByLabelText("Ghi chú 1")).toHaveValue("nhớ");
  });

  it("all: every panel is in the document", () => {
    render(<Tabs items={items} panelMount="all" />);
    expect(screen.getByText("Ba", { selector: "p" })).toBeInTheDocument();
  });
});

describe("FloatButton", () => {
  it("is a named button at the corner; extended shows its label", () => {
    render(
      <>
        <FloatButton icon={icon} label="Tạo bài mới" onClick={() => {}} />
        <FloatButton icon={icon} label="Viết" extended href="/viet" />
      </>,
    );
    const fab = screen.getByRole("button", { name: "Tạo bài mới" });
    expect(fab).toHaveClass("fixed", "size-control-lg");
    expect(fab.className).toContain("var(--th-bottom-bar,0rem)");
    expect(screen.getByRole("link", { name: "Viết" })).toHaveAttribute("href", "/viet");
  });

  it("a collapsible group opens and closes with Esc; its buttons are not fixed", async () => {
    const user = userEvent.setup();
    render(
      <FloatButtonGroup icon={icon} label="Thao tác nhanh">
        <FloatButton icon={icon} label="Ghi chú" />
      </FloatButtonGroup>,
    );
    const trigger = screen.getByRole("button", { name: "Thao tác nhanh" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Ghi chú" })).toBeNull();
    await user.click(trigger);
    expect(screen.getByRole("button", { name: "Ghi chú" })).not.toHaveClass("fixed");
    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("BackToTop shows after one screen and returns to the top, focusing main", async () => {
    const user = userEvent.setup();
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <ThemeProvider reducedMotion="reduce" scoped>
        <main>nội dung</main>
        <BackToTop />
      </ThemeProvider>,
    );
    expect(screen.queryByRole("button", { name: "Lên đầu trang" })).toBeNull();
    act(() => {
      Object.defineProperty(window, "scrollY", { value: window.innerHeight + 10, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    await user.click(screen.getByRole("button", { name: "Lên đầu trang" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    expect(screen.getByRole("main")).toHaveFocus();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
});
