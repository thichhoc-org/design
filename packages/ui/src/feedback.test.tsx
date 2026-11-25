import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AppProvider,
  Banner,
  bannerDismissals,
  Button,
  Dialog,
  notification,
  NOTIFICATION_DURATION,
  Popconfirm,
  Progress,
  Result,
  resultIllustrations,
  Sheet,
  Skeleton,
  Spinner,
  TOAST_TIMEOUT,
  ToastProvider,
  toast,
  useDialog,
  type DialogApi,
} from "./index.js";

afterEach(() => {
  act(() => {
    toast.dismiss();
    notification.close();
  });
  vi.useRealTimers();
  localStorage.clear();
});

describe("Banner (#35)", () => {
  it("fullWidth puts the content on the page frame", () => {
    render(<Banner fullWidth title="Bảo trì tối nay" />);
    const banner = screen.getByRole("status");
    expect(banner).toHaveClass("w-full", "border-b");
    expect(banner.firstElementChild).toHaveClass("max-w-page");
  });

  it("dismissKey remembers the dismissal across renders and storage", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { unmount } = render(<Banner dismissKey="promo" title="Ưu đãi" onDismiss={onDismiss} />);
    await user.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(screen.queryByText("Ưu đãi")).toBeNull();
    expect(localStorage.getItem("th:banner:promo")).toBe("1");
    unmount();
    render(<Banner dismissKey="promo" title="Ưu đãi" />);
    expect(screen.queryByText("Ưu đãi")).toBeNull();
    act(() => bannerDismissals.delete("promo"));
    expect(screen.getByText("Ưu đãi")).toBeInTheDocument();
  });
});

describe("Toast (#35)", () => {
  it("a loading toast stays until updated, then times out", () => {
    vi.useFakeTimers();
    render(<ToastProvider />);
    let id = "";
    act(() => {
      id = toast({ message: "Đang lưu…", tone: "loading" });
    });
    act(() => vi.advanceTimersByTime(TOAST_TIMEOUT.withAction * 2));
    expect(screen.getByText("Đang lưu…")).toBeInTheDocument();
    act(() => toast.update(id, { message: "Đã lưu", tone: "success" }));
    expect(screen.queryByText("Đang lưu…")).toBeNull();
    expect(screen.getByText("Đã lưu")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TOAST_TIMEOUT.plain + 1000));
    expect(screen.queryByText("Đã lưu")).toBeNull();
  });

  it("toast.promise shows loading, then the outcome, and passes the promise through", async () => {
    render(<ToastProvider />);
    let resolve!: (v: string) => void;
    let result: Promise<string>;
    act(() => {
      result = toast.promise(new Promise<string>((r) => (resolve = r)), {
        loading: "Đang gửi…",
        success: (name) => `Đã gửi ${name}`,
        error: "Không gửi được",
      });
    });
    expect(screen.getByText("Đang gửi…")).toBeInTheDocument();
    await act(async () => {
      resolve("bài 3");
      await expect(result).resolves.toBe("bài 3");
    });
    expect(screen.getByText("Đã gửi bài 3")).toBeInTheDocument();

    let failed: Promise<never>;
    act(() => {
      failed = toast.promise(Promise.reject(new Error("x")), { loading: "Đang gửi…", success: "ok", error: "Không gửi được" });
    });
    await act(async () => {
      await expect(failed).rejects.toThrow("x");
    });
    expect(screen.getByText("Không gửi được")).toBeInTheDocument();
  });
});

describe("Notification", () => {
  it("shows title, body and actions in its own region; an action runs and closes it", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<AppProvider />);
    act(() => {
      notification({ title: "Bài nộp mới", body: "Lan Anh vừa nộp bài.", tone: "info", actions: [{ label: "Xem bài", onClick: onOpen }] });
    });
    const region = screen.getByRole("region", { name: "Bảng thông báo" });
    expect(region).toHaveTextContent("Bài nộp mới");
    expect(region).toHaveTextContent("Lan Anh vừa nộp bài.");
    await user.click(within(region).getByRole("button", { name: "Xem bài" }));
    expect(onOpen).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(screen.queryByText("Bài nộp mới")).toBeNull());
  });

  it("leaves after 8 s without actions, stays with actions", () => {
    vi.useFakeTimers();
    render(<AppProvider />);
    act(() => {
      notification({ title: "Đã xuất bảng điểm" });
      notification({ title: "Cần duyệt", actions: [{ label: "Duyệt", onClick: () => {} }] });
    });
    act(() => vi.advanceTimersByTime(NOTIFICATION_DURATION + 1000));
    expect(screen.queryByText("Đã xuất bảng điểm")).toBeNull();
    expect(screen.getByText("Cần duyệt")).toBeInTheDocument();
  });
});

describe("Dialog (#35)", () => {
  let api: DialogApi;
  function Grab() {
    api = useDialog();
    return null;
  }

  it("status helpers show their tone icon and resolve on OK", async () => {
    const user = userEvent.setup();
    render(
      <AppProvider>
        <Grab />
      </AppProvider>,
    );
    let done = false;
    act(() => {
      void api.success({ title: "Đã nộp bài", body: "Thầy cô sẽ chấm trong 2 ngày." }).then(() => (done = true));
    });
    const dialog = await screen.findByRole("dialog", { name: "Đã nộp bài" });
    expect(dialog.querySelector("svg.text-success")).not.toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    await vi.waitFor(() => expect(done).toBe(true));
  });

  it("async onConfirm: loading while pending, stays open on error, closes on success", async () => {
    const user = userEvent.setup();
    render(
      <AppProvider>
        <Grab />
      </AppProvider>,
    );
    let attempt = 0;
    let finish!: () => void;
    let answer: Promise<boolean>;
    act(() => {
      answer = api.confirm({
        title: "Xoá lớp?",
        confirmLabel: "Xoá",
        danger: true,
        onConfirm: () => {
          attempt += 1;
          if (attempt === 1) return Promise.reject(new Error("offline"));
          return new Promise<void>((r) => (finish = r));
        },
      });
    });
    const dialog = await screen.findByRole("dialog", { name: "Xoá lớp?" });
    const ok = within(dialog).getByRole("button", { name: "Xoá" });
    await user.click(ok);
    await vi.waitFor(() => expect(ok).not.toHaveAttribute("aria-busy"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(ok);
    expect(ok).toHaveAttribute("aria-busy", "true");
    expect(within(dialog).getByRole("button", { name: "Huỷ" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(async () => finish());
    await expect(answer!).resolves.toBe(true);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("size and fullScreenOnPhone set the popup's width classes", async () => {
    render(<Dialog defaultOpen title="Biểu mẫu" size="md" fullScreenOnPhone />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveClass("max-w-reader", "max-sm:inset-0");
  });
});

describe("Sheet (#35)", () => {
  it("top and start sides, sizes, a pinned footer, and a nested sheet", async () => {
    const user = userEvent.setup();
    render(
      <Sheet
        defaultOpen
        side="start"
        size="md"
        title="Mục lục"
        actions={<Button>Áp dụng</Button>}
      >
        <Sheet trigger={<Button>Chi tiết</Button>} side="top" title="Chi tiết">
          <p>Con</p>
        </Sheet>
      </Sheet>,
    );
    const parent = await screen.findByRole("dialog", { name: "Mục lục" });
    expect(parent).toHaveClass("start-0", "max-w-reader");
    expect(within(parent).getByRole("button", { name: "Áp dụng" })).toBeInTheDocument();
    await user.click(within(parent).getByRole("button", { name: "Chi tiết" }));
    const child = await screen.findByRole("dialog", { name: "Chi tiết" });
    expect(child).toHaveClass("top-0");
    await vi.waitFor(() => expect(parent).toHaveAttribute("data-nested-dialog-open"));
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Chi tiết" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Mục lục" })).toBeInTheDocument();
  });
});

describe("Popconfirm", () => {
  it("danger: focus starts on cancel; Esc cancels", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <Popconfirm title="Xoá thẻ này?" danger confirmLabel="Xoá" onCancel={onCancel}>
        <Button variant="ghost">Xoá thẻ</Button>
      </Popconfirm>,
    );
    await user.click(screen.getByRole("button", { name: "Xoá thẻ" }));
    const popup = await screen.findByRole("dialog", { name: "Xoá thẻ này?" });
    await vi.waitFor(() => expect(within(popup).getByRole("button", { name: "Huỷ" })).toHaveFocus());
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("async confirm keeps it open with the button loading, then closes", async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    render(
      <Popconfirm title="Lưu bản nháp?" onConfirm={() => new Promise<void>((r) => (finish = r))}>
        <Button>Lưu</Button>
      </Popconfirm>,
    );
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    const popup = await screen.findByRole("dialog", { name: "Lưu bản nháp?" });
    const ok = within(popup).getByRole("button", { name: "Đồng ý" });
    await user.click(ok);
    expect(ok).toHaveAttribute("aria-busy", "true");
    await act(async () => finish());
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Progress", () => {
  it("is a named progressbar with a value; valueText replaces the percentage", () => {
    render(
      <>
        <Progress value={45} label="Tải tệp lên" />
        <Progress type="circle" value={3} max={5} valueText="3/5 bài" label="Bài đã làm" />
        <Progress type="dashboard" label="Đang chuẩn bị" />
        <Progress value={60} steps={5} status="success" />
      </>,
    );
    const upload = screen.getByRole("progressbar", { name: "Tải tệp lên" });
    expect(upload).toHaveAttribute("aria-valuenow", "45");
    expect(upload).toHaveTextContent("45%");
    const done = screen.getByRole("progressbar", { name: "Bài đã làm" });
    expect(done).toHaveAttribute("aria-valuetext", "3/5 bài");
    expect(done).toHaveTextContent("3/5 bài");
    expect(screen.getByRole("progressbar", { name: "Đang chuẩn bị" })).not.toHaveAttribute("aria-valuenow");
    const steps = screen.getByRole("progressbar", { name: "Tiến độ" });
    expect(steps.querySelectorAll(".bg-success")).toHaveLength(3);
  });
});

describe("Result", () => {
  it("404 defaults to the locale's copy and draws its illustration", () => {
    render(<Result status="notFound" actions={<Button>Về trang chủ</Button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeInTheDocument();
    expect(screen.getByText("Trang này không tồn tại hoặc đã được chuyển đi.")).toBeInTheDocument();
    expect(document.querySelector("svg")).not.toBeNull();
  });

  it("error is announced; illustration={null} hides the drawing", () => {
    render(<Result status="error" title="Không nộp được bài" illustration={null} headingLevel={2} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không nộp được bài");
    expect(document.querySelector("svg")).toBeNull();
  });

  it("every status has a drawing in palette tokens only", () => {
    for (const svg of Object.values(resultIllustrations)) {
      const fills = [...svg.matchAll(/(?:fill|stroke|stop-color)="([^"]+)"/g)].map((m) => m[1]!);
      for (const f of fills) expect(f === "none" || f.startsWith("var(--") || f.startsWith("url(#") || /^#[0-9a-f]{6}$/.test(f)).toBe(true);
    }
  });
});

describe("Skeleton presets (#35)", () => {
  it("a preset is a busy status region", () => {
    render(<Skeleton preset="table" rows={2} columns={3} label="Đang tải bảng điểm" />);
    const region = screen.getByRole("status", { name: "Đang tải bảng điểm" });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region.querySelectorAll("span[aria-hidden]")).toHaveLength(9);
  });
});

describe("Spinner (#35)", () => {
  it("overlay: delayed veil, content busy and inert while spinning", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <Spinner spinning delay={320}>
        <button>Nội dung</button>
      </Spinner>,
    );
    const content = screen.getByRole("button", { name: "Nội dung" }).parentElement!;
    expect(content).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("status")).toBeNull();
    act(() => vi.advanceTimersByTime(320));
    expect(screen.getByRole("status", { name: "Đang tải" })).toBeInTheDocument();
    expect(content).toHaveAttribute("inert");
    rerender(
      <Spinner spinning={false} delay={320}>
        <button>Nội dung</button>
      </Spinner>,
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(content).not.toHaveAttribute("aria-busy");
  });

  it("a fast load never shows the delayed spinner", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Spinner delay={320} />);
    act(() => vi.advanceTimersByTime(100));
    rerender(<Spinner delay={320} spinning={false} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
