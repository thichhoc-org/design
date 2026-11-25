import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookOpen } from "lucide-react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Affix,
  AppProvider,
  Banner,
  Button,
  ClientOnly,
  Dialog,
  Divider,
  FocusTrap,
  Heading,
  Icon,
  Paragraph,
  Portal,
  Spinner,
  Text,
  TextLink,
  ThemeProvider,
  themeAttributes,
  useDialog,
  useStrings,
  useTheme,
  VisuallyHidden,
  Watermark,
} from "./index.js";

afterEach(() => {
  for (const a of ["data-theme", "data-density", "data-motion", "lang"]) document.documentElement.removeAttribute(a);
});

describe("ThemeProvider", () => {
  it("a root provider writes its settings on <html> and restores them on unmount", () => {
    document.documentElement.setAttribute("lang", "vi");
    const { rerender, unmount } = render(
      <ThemeProvider scheme="auto" density="compact" reducedMotion="reduce" locale="en">
        x
      </ThemeProvider>,
    );
    const html = document.documentElement;
    expect(html).toHaveAttribute("data-theme", "auto");
    expect(html).toHaveAttribute("data-density", "compact");
    expect(html).toHaveAttribute("data-motion", "reduce");
    expect(html).toHaveAttribute("lang", "en");
    rerender(<ThemeProvider scheme="dark">x</ThemeProvider>);
    expect(html).toHaveAttribute("data-theme", "dark");
    expect(html).toHaveAttribute("data-density", "comfortable");
    unmount();
    expect(html).not.toHaveAttribute("data-theme");
    expect(html).toHaveAttribute("lang", "vi");
  });

  it("a nested provider scopes density and locale to a wrapper and inherits the rest", () => {
    let inner: ReturnType<typeof useTheme> | undefined;
    function Probe() {
      inner = useTheme();
      return null;
    }
    render(
      <ThemeProvider scheme="dark" strings={{ close: "Tắt" }}>
        <ThemeProvider density="compact">
          <span>bên trong</span>
          <Probe />
        </ThemeProvider>
      </ThemeProvider>,
    );
    const wrapper = screen.getByText("bên trong").parentElement!;
    expect(wrapper).toHaveAttribute("data-density", "compact");
    expect(wrapper).toHaveAttribute("lang", "vi");
    expect(wrapper).toHaveClass("contents");
    expect(inner).toMatchObject({ scheme: "dark", density: "compact", locale: "vi" });
    expect(inner?.strings.close).toBe("Tắt");
    expect(document.documentElement).toHaveAttribute("data-density", "comfortable");
  });

  it("themeAttributes gives the server-rendered <html> the same attributes", () => {
    expect(themeAttributes({ density: "compact" })).toEqual({
      "data-theme": "light",
      "data-density": "compact",
      "data-motion": "system",
      lang: "vi",
    });
  });

  it("locale switches every component's built-in strings; props still win", async () => {
    function Labels() {
      const t = useStrings();
      return <p>{t.copy}</p>;
    }
    render(
      <ThemeProvider locale="en">
        <Labels />
        <Spinner />
        <Banner title="Có bài mới" onDismiss={() => {}} />
        <TextLink href="https://thichhoc.com" external>
          thichhoc
        </TextLink>
        <Banner title="Khác" onDismiss={() => {}} dismissLabel="Ẩn" />
      </ThemeProvider>,
    );
    expect(screen.getByText("Copy")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /thichhoc\s*\(opens in a new tab\)/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ẩn" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("the dialog's close button follows the locale", async () => {
    render(
      <ThemeProvider locale="en">
        <Dialog open title="Xác nhận" />
      </ThemeProvider>,
    );
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("without a provider the strings are Vietnamese", () => {
    render(<Spinner />);
    expect(screen.getByRole("status", { name: "Đang tải" })).toBeInTheDocument();
  });

  it("density-sensitive classes read the density tokens", () => {
    render(
      <>
        <Button>Lưu</Button>
        <Button size="sm">Nhỏ</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Lưu" })).toHaveClass("h-control-md", "px-inset");
    // The hit pad is computed from --hit, so it still reaches 44 when compact shrinks the control.
    expect(screen.getByRole("button", { name: "Nhỏ" }).className).toContain("before:inset-y-[calc((100%_-_var(--hit))/2)]");
  });
});

describe("AppProvider / useDialog", () => {
  function Delete({ onResult }: { onResult: (ok: boolean) => void }) {
    const dialog = useDialog();
    return (
      <Button
        onClick={async () => onResult(await dialog.confirm({ title: "Xoá lớp 7A?", body: "Không hoàn tác được.", danger: true }))}
      >
        Xoá
      </Button>
    );
  }

  it("confirm resolves true on the confirm button and false on cancel", async () => {
    const user = userEvent.setup();
    const onResult = vi.fn();
    render(
      <AppProvider>
        <Delete onResult={onResult} />
      </AppProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Xoá" }));
    expect(await screen.findByRole("dialog", { name: "Xoá lớp 7A?" })).toBeInTheDocument();
    const ok = screen.getByRole("button", { name: "Đồng ý" });
    expect(ok).toHaveClass("bg-danger");
    await user.click(ok);
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(true));

    await user.click(screen.getByRole("button", { name: "Xoá" }));
    await user.click(await screen.findByRole("button", { name: "Huỷ" }));
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(false));
  });

  it("alert uses the locale and resolves on close", async () => {
    const user = userEvent.setup();
    const done = vi.fn();
    function Notice() {
      const dialog = useDialog();
      return <Button onClick={() => void dialog.alert({ title: "Saved" }).then(done)}>Open</Button>;
    }
    render(
      <AppProvider locale="en">
        <Notice />
      </AppProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(await screen.findByRole("button", { name: "OK" }));
    await waitFor(() => expect(done).toHaveBeenCalledOnce());
  });

  it("useDialog outside an AppProvider says what is missing", () => {
    function Lost() {
      useDialog();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Lost />)).toThrow(/AppProvider/);
  });
});

describe("Icon", () => {
  it("decorative by default, named with a label, sized and toned from tokens", () => {
    const { container } = render(
      <>
        <Icon icon={BookOpen} />
        <Icon icon={<BookOpen />} size="lg" tone="accent" label="Bài học" />
        <Icon svg='<svg viewBox="0 0 10 10"><circle r="5"/></svg>' size="sm" label="thichhoc" />
      </>,
    );
    const [decorative] = container.querySelectorAll("svg");
    expect(decorative).toHaveAttribute("aria-hidden", "true");
    expect(decorative).toHaveClass("size-icon");
    expect(screen.getByRole("img", { name: "Bài học" })).toHaveClass("size-icon-lg", "text-accent");
    const brand = screen.getByRole("img", { name: "thichhoc" });
    expect(brand).toHaveClass("size-icon-sm");
    expect(brand.querySelector("circle")).not.toBeNull();
  });
});

describe("Typography", () => {
  it("heading level and size are independent; h4+ fall back to the title size", () => {
    render(
      <>
        <Heading level={1}>Khoá học</Heading>
        <Heading level={2} size="h3">
          Phụ
        </Heading>
        <Heading level={5}>Sâu</Heading>
      </>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("text-h1", "font-display");
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass("text-h3");
    expect(screen.getByRole("heading", { level: 5 })).toHaveClass("text-title", "font-body");
  });

  it("text renders mark, code and kbd elements with tones", () => {
    render(
      <p>
        <Text mark>mấu chốt</Text> <Text code>npm i</Text> <Text kbd>Ctrl</Text>{" "}
        <Text tone="danger" strong>
          Sai
        </Text>{" "}
        <Text tone="muted">phụ</Text>
      </p>,
    );
    expect(screen.getByText("mấu chốt").tagName).toBe("MARK");
    expect(screen.getByText("npm i").tagName).toBe("CODE");
    expect(screen.getByText("Ctrl").tagName).toBe("KBD");
    expect(screen.getByText("Sai")).toHaveClass("text-danger", "font-semibold");
    expect(screen.getByText("phụ")).toHaveClass("text-ink-faint");
  });

  it("copyable writes to the clipboard and announces it", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const onCopy = vi.fn();
    render(<Text copyable={{ text: "https://thichhoc.com/l/7a", onCopy }}>Liên kết lớp</Text>);
    await user.click(screen.getByRole("button", { name: "Sao chép" }));
    expect(writeText).toHaveBeenCalledWith("https://thichhoc.com/l/7a");
    expect(onCopy).toHaveBeenCalledWith("https://thichhoc.com/l/7a");
    expect(await screen.findByRole("button", { name: "Đã sao chép" })).toBeInTheDocument();
  });

  it("a clamped paragraph offers expand only when it is cut", async () => {
    const user = userEvent.setup();
    const heights = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(50);
    render(
      <Paragraph maxLines={2} expandable>
        Một đoạn rất dài
      </Paragraph>,
    );
    const p = screen.getByText("Một đoạn rất dài");
    expect(p).toHaveClass("line-clamp-(--th-clamp)");
    expect(p.style.getPropertyValue("--th-clamp")).toBe("2");
    const toggle = screen.getByRole("button", { name: "Xem thêm" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(p).not.toHaveClass("line-clamp-(--th-clamp)");
    expect(screen.getByRole("button", { name: "Thu gọn" })).toHaveAttribute("aria-expanded", "true");
    heights.mockReturnValue(50);
    vi.restoreAllMocks();
  });

  it("a paragraph that fits shows no toggle", () => {
    render(
      <Paragraph maxLines={3} expandable>
        Ngắn
      </Paragraph>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Divider", () => {
  it("horizontal, vertical, dashed and labelled", () => {
    render(
      <>
        <Divider />
        <Divider orientation="vertical" dashed />
        <Divider>hoặc</Divider>
      </>,
    );
    const [h, v, labelled] = screen.getAllByRole("separator");
    expect(h).toHaveClass("border-t", "border-solid");
    expect(v).toHaveAttribute("aria-orientation", "vertical");
    expect(v).toHaveClass("border-dashed", "border-s");
    expect(labelled).toHaveAccessibleName("hoặc");
  });
});

describe("Watermark", () => {
  it("draws the locale's text over the content, hidden from screen readers but said once", () => {
    const { container } = render(
      <Watermark>
        <p>Đề thi</p>
      </Watermark>,
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("svg text")).toHaveTextContent("Bản xem thử");
    expect(container.querySelector(".sr-only")).toHaveTextContent("Bản xem thử");
  });
});

describe("Affix", () => {
  it("is sticky at the given offset", () => {
    render(<Affix top={64}>Thanh công cụ</Affix>);
    const el = screen.getByText("Thanh công cụ");
    expect(el).toHaveClass("sticky");
    expect(el.style.top).toBe("64px");
  });
});

describe("Utilities", () => {
  it("VisuallyHidden, ClientOnly and Portal", () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <>
        <VisuallyHidden>chỉ đọc</VisuallyHidden>
        <ClientOnly fallback={<span>đang chờ</span>}>
          <span>trình duyệt</span>
        </ClientOnly>
        <Portal container={host}>
          <span>nổi</span>
        </Portal>
      </>,
    );
    expect(screen.getByText("chỉ đọc")).toHaveClass("sr-only");
    expect(screen.getByText("trình duyệt")).toBeInTheDocument();
    expect(host).toHaveTextContent("nổi");
    host.remove();
  });

  it("FocusTrap cycles Tab inside and returns focus when released", async () => {
    const user = userEvent.setup();
    function Harness({ active }: { active: boolean }) {
      const second = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button>Ngoài</button>
          <FocusTrap active={active} initialFocus={second}>
            <button>Một</button>
            <button ref={second}>Hai</button>
          </FocusTrap>
        </>
      );
    }
    const { rerender } = render(<Harness active={false} />);
    screen.getByRole("button", { name: "Ngoài" }).focus();
    rerender(<Harness active />);
    expect(screen.getByRole("button", { name: "Hai" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Một" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Hai" })).toHaveFocus();
    act(() => rerender(<Harness active={false} />));
    expect(screen.getByRole("button", { name: "Ngoài" })).toHaveFocus();
  });
});
