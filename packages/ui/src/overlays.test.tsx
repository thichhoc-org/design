import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button, Dialog, DialogClose, Sheet, TOAST_TIMEOUT, ToastProvider, toast } from "./index.js";

describe("Dialog", () => {
  it("opens from its trigger, traps focus, Esc closes and returns focus", async () => {
    const user = userEvent.setup();
    render(
      <Dialog
        trigger={<Button variant="danger">Xoá lớp</Button>}
        title="Xoá lớp 7A?"
        body="Học sinh sẽ không vào lớp được nữa."
        actions={
          <>
            <DialogClose render={<Button variant="secondary">Huỷ</Button>} />
            <Button variant="danger">Xoá</Button>
          </>
        }
      />,
    );
    const trigger = screen.getByRole("button", { name: "Xoá lớp" });
    await user.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Xoá lớp 7A?" });
    expect(dialog).toHaveAccessibleDescription("Học sinh sẽ không vào lớp được nữa.");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("DialogClose closes it", async () => {
    const user = userEvent.setup();
    render(
      <Dialog
        defaultOpen
        title="Lưu thay đổi?"
        actions={<DialogClose render={<Button variant="secondary">Huỷ</Button>} />}
      />,
    );
    await user.click(await screen.findByRole("button", { name: "Huỷ" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("not dismissible: no close button, Esc does nothing", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    function Busy() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog
          open={open}
          onOpenChange={(o) => {
            onOpenChange(o);
            setOpen(o);
          }}
          dismissible={false}
          title="Đang tạo lớp"
        />
      );
    }
    render(<Busy />);
    await screen.findByRole("dialog");
    expect(screen.queryByRole("button", { name: "Đóng" })).toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("Sheet", () => {
  it("is a modal dialog named by its title with a close button", async () => {
    const user = userEvent.setup();
    render(
      <Sheet trigger={<Button>Bộ lọc</Button>} title="Lọc khoá học" side="end">
        <p>Nội dung</p>
      </Sheet>,
    );
    await user.click(screen.getByRole("button", { name: "Bộ lọc" }));
    await screen.findByRole("dialog", { name: "Lọc khoá học" });
    await user.click(screen.getByRole("button", { name: "Đóng" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Toast", () => {
  afterEach(() => {
    act(() => toast.dismiss());
    vi.useRealTimers();
  });

  it("toast() shows a message in the polite region; the action runs and closes it", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <Button onClick={() => toast({ message: "Đã xoá bài nộp", action: { label: "Hoàn tác", onClick: onUndo } })}>
          Xoá
        </Button>
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Xoá" }));
    const region = screen.getByRole("region", { name: "Thông báo" });
    expect(region).toHaveTextContent("Đã xoá bài nộp");
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(onUndo).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(screen.queryByText("Đã xoá bài nộp")).toBeNull());
  });

  it("auto-dismisses after 4 s; with an action after 8 s", () => {
    vi.useFakeTimers();
    render(<ToastProvider />);
    act(() => {
      toast({ message: "Đã lưu", tone: "success" });
    });
    expect(screen.getByText("Đã lưu")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TOAST_TIMEOUT.plain + 1000));
    expect(screen.queryByText("Đã lưu")).toBeNull();

    act(() => {
      toast({ message: "Đã chuyển vào thùng rác", action: { label: "Hoàn tác", onClick: () => {} } });
    });
    act(() => vi.advanceTimersByTime(TOAST_TIMEOUT.plain + 1000));
    expect(screen.getByText("Đã chuyển vào thùng rác")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TOAST_TIMEOUT.withAction));
    expect(screen.queryByText("Đã chuyển vào thùng rác")).toBeNull();
  });

  it("the close button dismisses it", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);
    act(() => {
      toast("Không gửi được, thử lại sau");
    });
    // Base UI keeps the close button out of the live announcement (aria-hidden), so find it by its label.
    await user.click(screen.getByLabelText("Đóng"));
    await vi.waitFor(() => expect(screen.queryByText("Không gửi được, thử lại sau")).toBeNull());
  });
});
