import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  AppShell,
  Button,
  Cluster,
  frameClass,
  Grid,
  GridItem,
  Masonry,
  PageHeader,
  resolveSpan,
  Space,
  Splitter,
  Stack,
  TextField,
} from "./index.js";

describe("Stack / Cluster", () => {
  it("map gap, align and justify to the space scale", () => {
    render(
      <>
        <Stack data-testid="stack" gap="lg" align="center">
          <span>a</span>
        </Stack>
        <Cluster data-testid="cluster" gap="xs" justify="between" wrap={false} render={<ul />}>
          <li>b</li>
        </Cluster>
      </>,
    );
    expect(screen.getByTestId("stack")).toHaveClass("flex-col", "gap-6", "items-center");
    const cluster = screen.getByTestId("cluster");
    expect(cluster.tagName).toBe("UL");
    expect(cluster).toHaveClass("gap-2", "justify-between", "flex-nowrap");
    expect(cluster).not.toHaveClass("flex-wrap");
  });
});

describe("Space", () => {
  it("spaces controls; compact joins them into a named group", () => {
    render(
      <>
        <Space data-testid="row">
          <Button>Lưu</Button>
        </Space>
        <Space compact label="Tìm kiếm">
          <TextField label="Từ khoá" />
          <Button>Tìm</Button>
        </Space>
      </>,
    );
    expect(screen.getByTestId("row")).toHaveClass("gap-3", "flex-wrap");
    const group = screen.getByRole("group", { name: "Tìm kiếm" });
    expect(group).toHaveClass("gap-0", "items-end");
    expect(group.className).toContain("[&>*:not(:first-child)]:-ms-px");
    // TextField marks its frame so the group can square its inner corners
    expect(within(group).getByRole("textbox").closest("[data-th-join]")).not.toBeNull();
  });
});

describe("Grid", () => {
  it("resolves spans mobile-first, each breakpoint inheriting the one below", () => {
    expect(resolveSpan()).toEqual({ base: 12, sm: 12, md: 12, lg: 12, xl: 12 });
    expect(resolveSpan(4)).toEqual({ base: 4, sm: 4, md: 4, lg: 4, xl: 4 });
    expect(resolveSpan({ md: 6, xl: 3 })).toEqual({ base: 12, sm: 12, md: 6, lg: 6, xl: 3 });
    expect(resolveSpan({ base: 0, lg: 20 })).toEqual({ base: 1, sm: 1, md: 1, lg: 12, xl: 12 });
  });

  it("is 12 columns with the page gutter; items carry their spans", () => {
    render(
      <Grid data-testid="grid">
        <GridItem data-testid="item" span={{ base: 12, md: 6 }}>
          x
        </GridItem>
      </Grid>,
    );
    expect(screen.getByTestId("grid")).toHaveClass("grid-cols-12", "gap-gutter", "sm:gap-gutter-wide");
    const item = screen.getByTestId("item");
    expect(item.style.getPropertyValue("--th-span")).toBe("12");
    expect(item.style.getPropertyValue("--th-span-md")).toBe("6");
    expect(item.style.getPropertyValue("--th-span-xl")).toBe("6");
  });
});

describe("Masonry", () => {
  it("keeps every card whole, in order, with token column widths", () => {
    render(
      <Masonry data-testid="wall" maxColumns={3} minColumnWidth={200}>
        <p>một</p>
        <p>hai</p>
        {null}
        <p>ba</p>
      </Masonry>,
    );
    const wall = screen.getByTestId("wall");
    expect(wall.style.columnWidth).toBe("12.5rem");
    expect(wall.style.columnCount).toBe("3");
    expect([...wall.children].map((c) => c.textContent)).toEqual(["một", "hai", "ba"]);
    expect(wall.children[0]).toHaveClass("break-inside-avoid");
  });
});

describe("Splitter", () => {
  it("is a focusable ARIA separator moved by arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    const onSizeChange = vi.fn();
    render(<Splitter start="Soạn" end="Xem trước" onSizeChange={onSizeChange} min={20} max={80} step={10} />);
    const bar = screen.getByRole("separator", { name: "Đổi kích thước khung" });
    expect(bar).toHaveAttribute("aria-orientation", "vertical");
    expect(bar).toHaveAttribute("aria-valuenow", "50");
    expect(bar).toHaveAttribute("aria-valuemin", "20");
    expect(bar).toHaveAttribute("aria-valuemax", "80");
    expect(document.getElementById(bar.getAttribute("aria-controls")!)).toHaveTextContent("Soạn");
    await user.tab();
    expect(bar).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(bar).toHaveAttribute("aria-valuenow", "60");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(bar).toHaveAttribute("aria-valuenow", "40");
    await user.keyboard("{End}");
    expect(bar).toHaveAttribute("aria-valuenow", "80");
    await user.keyboard("{ArrowRight}");
    expect(bar).toHaveAttribute("aria-valuenow", "80");
    await user.keyboard("{Home}");
    expect(bar).toHaveAttribute("aria-valuenow", "20");
    expect(onSizeChange).toHaveBeenLastCalledWith(20);
  });

  it("vertical uses up/down; dragging follows the pointer", () => {
    render(<Splitter orientation="vertical" start="Trên" end="Dưới" />);
    const bar = screen.getByRole("separator");
    expect(bar).toHaveAttribute("aria-orientation", "horizontal");
    fireEvent.keyDown(bar, { key: "ArrowDown" });
    expect(bar).toHaveAttribute("aria-valuenow", "55");
    const root = bar.parentElement!;
    root.getBoundingClientRect = () => ({ top: 0, left: 0, width: 400, height: 200 }) as DOMRect;
    bar.setPointerCapture = () => {};
    fireEvent.pointerDown(bar, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 0, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(bar, { pointerId: 1 });
    expect(bar).toHaveAttribute("aria-valuenow", "25");
    fireEvent.pointerMove(bar, { clientX: 0, clientY: 150, pointerId: 1 });
    expect(bar).toHaveAttribute("aria-valuenow", "25");
  });
});

describe("PageHeader", () => {
  it("has the page's h1, a back link, a breadcrumb slot and actions", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(
      <PageHeader
        title="Lớp 9A"
        description="32 học sinh"
        back={{ onClick: onBack }}
        breadcrumb={<nav aria-label="Vị trí">Trang chủ / Lớp</nav>}
        actions={<Button>Thêm học sinh</Button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Lớp 9A" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Vị trí" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Thêm học sinh" })).toBeInTheDocument();
  });

  it("back with href is a link", () => {
    render(<PageHeader title="Bài 3" back={{ href: "/khoa-hoc", label: "Khoá học" }} />);
    expect(screen.getByRole("link", { name: "Khoá học" })).toHaveAttribute("href", "/khoa-hoc");
  });
});

describe("AppShell", () => {
  const nav = [
    { label: "Trang chủ", icon: <svg />, href: "/", current: true },
    { label: "Lớp học", icon: <svg />, href: "/lop" },
    { label: "Cài đặt", icon: <svg />, onClick: () => {} },
  ];

  it("header and content share the page gutter (the logo edge is the content edge)", () => {
    render(
      <AppShell brand={<span>thichhoc</span>} footer="© thichhoc">
        <p>Nội dung</p>
      </AppShell>,
    );
    const main = screen.getByRole("main");
    const headerFrame = screen.getByText("thichhoc").parentElement!.parentElement!;
    for (const el of [main, headerFrame]) expect(el).toHaveClass("px-gutter", "sm:px-gutter-wide");
    expect(main).toHaveClass(...frameClass("page").split(" "));
    expect(screen.getByRole("contentinfo")).toHaveTextContent("© thichhoc");
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("skip link targets the main content", () => {
    render(<AppShell>x</AppShell>);
    const skip = screen.getByRole("link", { name: "Bỏ qua đến nội dung" });
    expect(skip.getAttribute("href")).toBe(`#${screen.getByRole("main").id}`);
  });

  it("renders the nav as side nav (lg up) and bottom bar (below lg), marking the current page", () => {
    render(<AppShell nav={nav}>x</AppShell>);
    const navs = screen.getAllByRole("navigation", { name: "Điều hướng chính" });
    expect(navs).toHaveLength(2);
    const [side, bottom] = navs as [HTMLElement, HTMLElement];
    expect(side).toHaveClass("hidden", "lg:flex");
    expect(bottom).toHaveClass("lg:hidden", "fixed");
    for (const n of navs) {
      expect(within(n).getByRole("link", { name: "Trang chủ" })).toHaveAttribute("aria-current", "page");
      expect(within(n).getByRole("link", { name: "Lớp học" })).not.toHaveAttribute("aria-current");
      expect(within(n).getByRole("button", { name: "Cài đặt" })).toHaveAttribute("type", "button");
    }
  });

  it("the side nav collapses to icons and keeps the labels for screen readers", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <AppShell nav={nav} onNavCollapsedChange={onChange}>
        x
      </AppShell>,
    );
    const toggle = screen.getByRole("button", { name: "Thu gọn thanh bên" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
    const expand = screen.getByRole("button", { name: "Mở rộng thanh bên" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    const side = screen.getAllByRole("navigation")[0]!;
    expect(side).toHaveClass("w-[calc(var(--hit)+var(--spacing)*6)]");
    expect(within(side).getByRole("link", { name: "Lớp học" })).toBeInTheDocument();
  });

  it("reader width frames the content at the reading measure", () => {
    render(<AppShell width="reader">x</AppShell>);
    expect(screen.getByRole("main")).toHaveClass("max-w-reader");
  });
});
