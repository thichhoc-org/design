import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { focusRing, focusRingInset, focusRingWithin } from "./classes.js";
import { Button, IconButton, TextLink } from "./index.js";

describe("focus ring", () => {
  it("draws the ink inner ring and the pollen halo from the focus tokens, never pollen alone", () => {
    for (const ring of [focusRing, focusRingInset, focusRingWithin]) {
      expect(ring).toMatch(/outline-\(length:--focus-inner-width\)/);
      expect(ring).toMatch(/outline-focus-inner/);
      expect(ring).toMatch(/ring-focus-halo/);
      expect(ring).not.toMatch(/pollen/);
    }
  });
});

describe("Button", () => {
  it("is a button named by its label; click and keyboard both press it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Lưu</Button>);
    const button = screen.getByRole("button", { name: "Lưu" });
    expect(button).toHaveAttribute("type", "button");
    await user.click(button);
    await user.tab();
    await user.tab({ shift: true });
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("disabled: not focusable, ignores presses", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Gửi
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Gửi" });
    expect(button).toBeDisabled();
    await user.click(button);
    await user.tab();
    expect(button).not.toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loading: keeps its name and focus, is busy, ignores presses", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Thanh toán</Button>);
    const button = screen.getByRole("button", { name: "Thanh toán" });
    button.focus();
    rerender(
      <Button onClick={onClick} loading>
        Thanh toán
      </Button>,
    );
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Thanh toán" })).toBe(button);
    await user.click(button);
    await user.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("href renders a link with the button look", () => {
    render(
      <Button href="/khoa-hoc" variant="secondary">
        Xem khoá học
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Xem khoá học" });
    expect(link).toHaveAttribute("href", "/khoa-hoc");
    expect(link).toHaveClass("border-rule-strong", "h-control-md");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("render swaps the link element (next/link style)", () => {
    function FakeLink(props: React.ComponentProps<"a">) {
      return <a data-router="" {...props} />;
    }
    render(<Button render={<FakeLink href="/hoc" />}>Học tiếp</Button>);
    const link = screen.getByRole("link", { name: "Học tiếp" });
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("href", "/hoc");
  });

  it("variant, size and expand map to token classes", () => {
    render(
      <Button variant="danger" size="lg" expand>
        Xoá tài khoản
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass("bg-danger", "text-on-accent", "h-control-lg", "w-full");
  });
});

describe("IconButton", () => {
  it("uses label as the accessible name", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<IconButton icon={<svg />} label="Quay lại" onClick={onClick} />);
    await user.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("disabled and loading ignore presses", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <IconButton icon={<svg />} label="Tìm" disabled onClick={onClick} />
        <IconButton icon={<svg />} label="Tải lại" loading onClick={onClick} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Tìm" }));
    await user.click(screen.getByRole("button", { name: "Tải lại" }));
    expect(screen.getByRole("button", { name: "Tải lại" })).toHaveAttribute("aria-busy", "true");
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("TextLink", () => {
  it("is a link; external opens a new tab and says so", () => {
    render(
      <TextLink href="https://thichhoc.com/branding" external>
        Bộ nhận diện
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: /^Bộ nhận diện\s*\(mở trong tab mới\)$/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("tone ink uses the ink colour", () => {
    render(
      <TextLink href="/privacy" tone="ink">
        Quyền riêng tư
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: "Quyền riêng tư" });
    expect(link).toHaveClass("text-ink");
    expect(link).not.toHaveAttribute("target");
  });
});
