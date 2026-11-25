import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Avatar, Badge, Banner, Button, Card, EmptyState, ListRow, Skeleton, Spinner, initials } from "./index.js";

describe("Avatar", () => {
  it("initials take the last two words, keep diacritics", () => {
    expect(initials("Nguyễn Lan Anh")).toBe("LA");
    expect(initials("Đức Trí")).toBe("ĐT");
    expect(initials("  Minh ")).toBe("M");
    expect(initials("Nguyễn Ánh")).toBe("NÁ");
  });

  it("without a photo: an img named by the person, showing initials", () => {
    render(<Avatar name="Trần Thu Hà" size="lg" />);
    const avatar = screen.getByRole("img", { name: "Trần Thu Hà" });
    expect(avatar).toHaveTextContent("TH");
    expect(avatar).toHaveClass("size-14");
  });

  it("decorative avatars are hidden from screen readers", () => {
    render(<Avatar name="Lê Minh" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("Badge", () => {
  it("soft and solid tones use paired token colours", () => {
    render(
      <>
        <Badge tone="success">Đã nộp</Badge>
        <Badge tone="danger" emphasis="solid">
          Quá hạn
        </Badge>
      </>,
    );
    expect(screen.getByText("Đã nộp").parentElement).toHaveClass("bg-success-soft", "text-success", "rounded-sm");
    expect(screen.getByText("Quá hạn").parentElement).toHaveClass("bg-danger", "text-on-accent");
  });
});

describe("Banner", () => {
  it("danger and warning are alerts; info is a status; dismiss calls back", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <>
        <Banner tone="danger" title="Thanh toán thất bại" body="Thẻ đã hết hạn." />
        <Banner tone="info" title="Có bài học mới" onDismiss={onDismiss} />
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Thanh toán thất bại");
    expect(screen.getByRole("status")).toHaveTextContent("Có bài học mới");
    await user.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe("Card", () => {
  it("static by default; interactive becomes one button; href becomes a link", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <Card>Tĩnh</Card>
        <Card interactive onClick={onClick}>
          Toán lớp 6
        </Card>
        <Card href="/khoa-hoc/van">Ngữ văn</Card>
      </>,
    );
    expect(screen.getByText("Tĩnh").tagName).toBe("DIV");
    await user.click(screen.getByRole("button", { name: "Toán lớp 6" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Ngữ văn" })).toHaveAttribute("href", "/khoa-hoc/van");
  });
});

describe("ListRow", () => {
  it("a plain row is not interactive; onClick makes it a button; href a link", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <ListRow title="Phạm Anh" subtitle="anh@thichhoc.com" />
        <ListRow title="Thông báo" chevron onClick={onClick} />
        <ListRow title="Hồ sơ" href="/ho-so" chevron />
      </>,
    );
    expect(screen.queryByRole("button", { name: /Phạm Anh/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Hồ sơ" })).toHaveAttribute("href", "/ho-so");
  });

  it("disabled row ignores presses", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ListRow title="Xuất dữ liệu" onClick={onClick} disabled />);
    const row = screen.getByRole("button", { name: "Xuất dữ liệu" });
    expect(row).toBeDisabled();
    await user.click(row);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Spinner and Skeleton", () => {
  it("Spinner is a status with a Vietnamese default label; Skeleton is hidden", () => {
    const { container } = render(
      <>
        <Spinner />
        <Skeleton shape="circle" />
      </>,
    );
    expect(screen.getByRole("status", { name: "Đang tải" })).toBeInTheDocument();
    expect(container.querySelector(".rounded-pill[aria-hidden]")).not.toBeNull();
  });
});

describe("EmptyState", () => {
  it("neutral: a heading and the next step; danger: an alert", () => {
    render(
      <>
        <EmptyState title="Chưa có lớp nào" body="Tạo lớp đầu tiên để mời học sinh." action={<Button>Tạo lớp</Button>} />
        <EmptyState tone="danger" title="Không tải được danh sách" headingLevel={3} />
      </>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Chưa có lớp nào" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo lớp" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được danh sách");
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
  });
});
