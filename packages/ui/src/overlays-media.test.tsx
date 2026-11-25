import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Button,
  Carousel,
  CAROUSEL_INTERVAL,
  IconButton,
  Image,
  ImageGallery,
  Popover,
  QRCode,
  ThemeProvider,
  Tooltip,
  Tour,
  type TourStep,
} from "./index.js";
import { CopyIcon } from "./icons.js";

afterEach(() => {
  vi.useRealTimers();
});

describe("Tooltip", () => {
  it("shows on keyboard focus and closes on Esc; the trigger keeps its own name", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Sao chép liên kết">
        <IconButton icon={<CopyIcon />} label="Sao chép liên kết" />
      </Tooltip>,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Sao chép liên kết" });
    expect(trigger).toHaveFocus();
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("Sao chép liên kết");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("disabled never opens", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Gợi ý" disabled>
        <Button>Lưu</Button>
      </Tooltip>,
    );
    await user.tab();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

describe("Popover", () => {
  it("opens on click as a dialog named by its title; the close button and Esc close it", async () => {
    const user = userEvent.setup();
    render(
      <Popover title="Điểm chuyên cần" content="Tính trên số buổi có mặt.">
        <Button variant="ghost">Cách tính</Button>
      </Popover>,
    );
    const trigger = screen.getByRole("button", { name: "Cách tính" });
    await user.click(trigger);
    const popup = await screen.findByRole("dialog", { name: "Điểm chuyên cần" });
    expect(popup).toHaveTextContent("Tính trên số buổi có mặt.");
    await user.click(within(popup).getByRole("button", { name: "Đóng" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("without a title it is named by label and has no close button", async () => {
    const user = userEvent.setup();
    render(
      <Popover label="Thông tin" trigger="hover" content="Nội dung">
        <Button>i</Button>
      </Popover>,
    );
    // A hover popover still opens on click, so touch and keyboard users reach it.
    await user.click(screen.getByRole("button", { name: "i" }));
    const popup = await screen.findByRole("dialog", { name: "Thông tin" });
    expect(within(popup).queryByRole("button", { name: "Đóng" })).toBeNull();
  });
});

describe("Tour", () => {
  function Demo({ onFinish, onSkip }: { onFinish?: () => void; onSkip?: () => void }) {
    const create = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    const steps: TourStep[] = [
      { target: create, title: "Tạo lớp đầu tiên", body: "Bấm đây để mời học sinh." },
      { target: "#gradebook", title: "Sổ điểm" },
      { title: "Xong rồi!" },
    ];
    return (
      <>
        <Button onClick={() => setOpen(true)}>Hướng dẫn</Button>
        <Button ref={create}>Tạo lớp</Button>
        <div id="gradebook">Sổ điểm</div>
        <Tour steps={steps} open={open} onOpenChange={setOpen} onFinish={onFinish} onSkip={onSkip} />
      </>
    );
  }

  it("walks forward and back with buttons and arrow keys, then finishes", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Demo onFinish={onFinish} />);
    await user.click(screen.getByRole("button", { name: "Hướng dẫn" }));
    const card = await screen.findByRole("dialog", { name: "Tạo lớp đầu tiên" });
    expect(card).toHaveAccessibleDescription(/Bấm đây để mời học sinh\.\s*Bước 1\/3/);
    await vi.waitFor(() => expect(within(card).getByRole("button", { name: "Tiếp" })).toHaveFocus());
    expect(within(card).queryByRole("button", { name: "Quay lại" })).toBeNull();
    await user.keyboard("{ArrowRight}");
    expect(await screen.findByRole("dialog", { name: "Sổ điểm" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(await screen.findByRole("dialog", { name: "Tạo lớp đầu tiên" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tiếp" }));
    await user.click(screen.getByRole("button", { name: "Tiếp" }));
    await user.click(await screen.findByRole("button", { name: "Xong" }));
    expect(onFinish).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("Esc skips; a press on the page does not", async () => {
    const user = userEvent.setup();
    const onSkip = vi.fn();
    render(<Demo onSkip={onSkip} />);
    await user.click(screen.getByRole("button", { name: "Hướng dẫn" }));
    await screen.findByRole("dialog");
    fireEvent.pointerDown(document.body);
    fireEvent.mouseDown(document.body);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSkip).toHaveBeenCalledOnce();
  });
});

describe("Carousel", () => {
  const slides = ["Một", "Hai", "Ba"].map((s) => <div key={s}>{s}</div>);

  it("is a named region of slides; dots and arrows move it; hidden slides are inert", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(
      <Carousel label="Hoạt động" onIndexChange={onIndexChange}>
        {slides}
      </Carousel>,
    );
    const region = screen.getByRole("region", { name: "Hoạt động" });
    expect(region).toHaveAttribute("aria-roledescription", "Trình chiếu");
    const groups = within(region).getAllByRole("group", { hidden: true });
    expect(groups[0]).toHaveAccessibleName("1 trên 3");
    expect(groups[1]).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Trang trước" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Đến trang 3" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole("button", { name: "Đến trang 3" })).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("button", { name: "Trang sau" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Trang trước" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it("autoplay advances, pauses on focus and on the pause button, and loops", () => {
    vi.useFakeTimers();
    const onIndexChange = vi.fn();
    render(
      <Carousel autoplay onIndexChange={onIndexChange}>
        {slides}
      </Carousel>,
    );
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    const pause = screen.getByRole("button", { name: "Tạm dừng tự chạy" });
    act(() => pause.focus());
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL * 2));
    expect(onIndexChange).toHaveBeenCalledTimes(1);
    act(() => pause.click());
    act(() => pause.blur());
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL * 2));
    expect(onIndexChange).toHaveBeenCalledTimes(1);
    act(() => screen.getByRole("button", { name: "Tiếp tục tự chạy" }).click());
    act(() => screen.getByRole("button", { name: "Tạm dừng tự chạy" }).blur());
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL));
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
  });

  it("never autoplays on its own under reduced motion", () => {
    vi.useFakeTimers();
    const onIndexChange = vi.fn();
    render(
      <ThemeProvider reducedMotion="reduce" scoped>
        <Carousel autoplay onIndexChange={onIndexChange}>
          {slides}
        </Carousel>
      </ThemeProvider>,
    );
    act(() => vi.advanceTimersByTime(CAROUSEL_INTERVAL * 3));
    expect(onIndexChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Tiếp tục tự chạy" })).toBeInTheDocument();
  });

  it("← → Home End move it while focus is inside", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(<Carousel onIndexChange={onIndexChange}>{slides}</Carousel>);
    act(() => screen.getByRole("button", { name: "Đến trang 1" }).focus());
    await user.keyboard("{End}");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    await user.keyboard("{ArrowLeft}");
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });
});

describe("Image", () => {
  it("shows a placeholder while loading, then the image", () => {
    const { container } = render(<Image src="/a.jpg" alt="Lớp 7A" ratio={4 / 3} />);
    expect(container.querySelector(".animate-th-shimmer")).not.toBeNull();
    const img = screen.getByRole("img", { name: "Lớp 7A" });
    fireEvent.load(img);
    expect(container.querySelector(".animate-th-shimmer")).toBeNull();
  });

  it("on error: the error box in words, or the fallback", () => {
    const { rerender } = render(<Image src="/missing.jpg" alt="Lớp 7A" />);
    fireEvent.error(screen.getByRole("img", { name: "Lớp 7A" }));
    expect(screen.getByRole("img", { name: "Lớp 7A: Không tải được ảnh" })).toBeInTheDocument();
    rerender(<Image src="/missing2.jpg" alt="Lớp 7B" fallback="/fallback.png" />);
    fireEvent.error(screen.getByRole("img", { name: "Lớp 7B" }));
    expect(screen.getByRole("img", { name: "Lớp 7B" })).toHaveAttribute("src", "/fallback.png");
  });

  it("preview opens the viewer: zoom, rotate, reset, Esc returns focus", async () => {
    const user = userEvent.setup();
    render(<Image src="/a.jpg" alt="Lớp 7A" preview />);
    const open = screen.getByRole("button", { name: "Xem ảnh lớn: Lớp 7A" });
    await user.click(open);
    const viewer = await screen.findByRole("dialog", { name: "Lớp 7A" });
    const big = within(viewer).getByRole("img", { name: "Lớp 7A" });
    expect(within(viewer).getByRole("button", { name: "Thu nhỏ" })).toBeDisabled();
    await user.click(within(viewer).getByRole("button", { name: "Phóng to" }));
    expect(big.style.transform).toContain("scale(1.5)");
    await user.click(within(viewer).getByRole("button", { name: "Xoay phải" }));
    expect(big.style.transform).toContain("rotate(90deg)");
    await user.keyboard("0");
    expect(big.style.transform).toBe("translate(0px, 0px) scale(1) rotate(0deg)");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(open).toHaveFocus();
  });

  it("a gallery opens at the thumbnail and steps through", async () => {
    const user = userEvent.setup();
    render(
      <ImageGallery
        images={[
          { src: "/a.jpg", alt: "Ảnh A" },
          { src: "/b.jpg", alt: "Ảnh B" },
          { src: "/c.jpg", alt: "Ảnh C" },
        ]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Xem ảnh lớn: Ảnh B" }));
    const viewer = await screen.findByRole("dialog", { name: "Ảnh B" });
    expect(viewer).toHaveTextContent("Ảnh 2 trên 3");
    await vi.waitFor(() => expect(viewer).toContainElement(document.activeElement as HTMLElement));
    await user.keyboard("{ArrowRight}");
    expect(await screen.findByRole("dialog", { name: "Ảnh C" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ảnh sau" }));
    expect(await screen.findByRole("dialog", { name: "Ảnh A" })).toBeInTheDocument();
  });
});

describe("QRCode", () => {
  it("is an image named by its value, dark on light in every scheme", () => {
    render(<QRCode value="https://thichhoc.com/lop/7a" />);
    const img = screen.getByRole("img", { name: "Mã QR: https://thichhoc.com/lop/7a" });
    expect(img.querySelector("svg path")).not.toBeNull();
    expect(img.querySelector("svg image")).not.toBeNull();
    expect(img.parentElement!.style.getPropertyValue("--ink")).not.toBe("");
  });

  it("expired: says so and offers a refresh", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    render(<QRCode value="abc" status="expired" onRefresh={onRefresh} logo={false} />);
    expect(screen.getByText("Mã QR đã hết hạn")).toBeInTheDocument();
    expect(screen.getByRole("img").querySelector("svg image")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Làm mới" }));
    expect(onRefresh).toHaveBeenCalledOnce();
  });
});
