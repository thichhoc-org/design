import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Form, FormActions, FormField, useForm, useWatch } from "./form.js";
import { FormList } from "./form-list.js";
import { checkRules, type FormInstance, type FormValues } from "./form-store.js";
import { strings } from "./strings.js";
import { TextField } from "./text-field.js";
import { ThemeProvider } from "./theme-provider.js";

const vi_ = strings.vi;

describe("checkRules (the same table as Flutter's form_test.dart)", () => {
  const table: [unknown, Parameters<typeof checkRules>[1], string | undefined][] = [
    ["", [{ required: true }], "Họ tên không được để trống"],
    ["  ", [{ required: true, whitespace: true }], "Họ tên không được để trống"],
    ["  ", [{ required: true }], undefined],
    [[], [{ required: true }], "Họ tên không được để trống"],
    [false, [{ required: true }], "Họ tên không được để trống"],
    ["ab", [{ min: 3 }], "Họ tên cần ít nhất 3 ký tự"],
    ["abcd", [{ max: 3 }], "Họ tên chỉ được tối đa 3 ký tự"],
    ["Lợi", [{ min: 3 }], undefined],
    [5, [{ min: 10 }], "Họ tên phải từ 10 trở lên"],
    [50, [{ max: 10 }], "Họ tên không được lớn hơn 10"],
    [["a"], [{ min: 2 }], "Họ tên: chọn ít nhất 2"],
    [["a", "b", "c"], [{ max: 2 }], "Họ tên: chọn tối đa 2"],
    ["lan@", [{ type: "email" }], "Họ tên cần có dạng ten@vidu.com"],
    ["lan@thichhoc.com", [{ type: "email" }], undefined],
    ["thichhoc.com", [{ type: "url" }], "Họ tên cần có dạng https://vidu.com"],
    ["https://thichhoc.com", [{ type: "url" }], undefined],
    ["12a", [{ type: "number" }], "Họ tên phải là số"],
    ["1.5", [{ type: "integer" }], "Họ tên phải là số nguyên"],
    ["0912", [{ pattern: /^\d{10}$/ }], "Họ tên chưa đúng định dạng"],
    ["", [{ min: 3 }], undefined], // empty and not required: other rules wait
    ["ab", [{ min: 3, message: "Ít nhất {min} chữ" }], "Ít nhất 3 chữ"],
    ["x", [{ validate: (v) => (v === "x" ? "Không dùng x" : undefined) }], "Không dùng x"],
  ];
  it.each(table)("%j %j → %j", (value, rules, expected) => {
    expect(checkRules(value, rules, "Họ tên", {}, vi_).error).toBe(expected);
  });

  it("falls back to 'Mục này' without a label", () => {
    expect(checkRules("", [{ required: true }], undefined, {}, vi_).error).toBe("Mục này không được để trống");
  });
});

function Signup({
  onFinish = () => {},
  form,
  initialValues = { name: "", email: "" },
}: {
  onFinish?: (v: FormValues) => unknown;
  form?: FormInstance;
  initialValues?: FormValues;
}) {
  return (
    <Form form={form} initialValues={initialValues} onFinish={onFinish}>
      <FormField name="name" required>
        <TextField label="Họ tên" />
      </FormField>
      <FormField name="email" required rules={[{ type: "email" }]} hint="Dùng để đăng nhập">
        <TextField label="Email" type="email" />
      </FormField>
      <FormActions>
        <Button type="submit">Đăng ký</Button>
      </FormActions>
    </Form>
  );
}

describe("Form + FormField", () => {
  it("labels the input with the FormField's label and marks it required", () => {
    render(<Signup />);
    const name = screen.getByRole("textbox", { name: "Họ tên" });
    expect(name).toBeRequired();
    // the visible copy carries the asterisk and is hidden from screen readers
    expect(screen.getAllByText("*")[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("checks a field when it is left, in Vietnamese, and clears the error as soon as it is fixed", async () => {
    const user = userEvent.setup();
    render(<Signup />);
    const name = screen.getByRole("textbox", { name: "Họ tên" });
    await user.click(name);
    await user.tab();
    expect(await screen.findByText("Họ tên không được để trống")).toBeInTheDocument();
    expect(name).toHaveAttribute("aria-invalid", "true");
    await user.type(name, "Lan");
    expect(screen.queryByText("Họ tên không được để trống")).not.toBeInTheDocument();
  });

  it("a failed submit shows the summary with links and focuses the first failing field", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Signup onFinish={onFinish} />);
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));
    const summary = await screen.findByRole("alert");
    expect(within(summary).getByText("Còn 2 mục cần sửa")).toBeInTheDocument();
    const links = within(summary).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Họ tên không được để trống", "Email không được để trống"]);
    expect(screen.getByRole("textbox", { name: "Họ tên" })).toHaveFocus();
    await user.click(links[1]!);
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("submits the values once every field passes", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Signup onFinish={onFinish} />);
    await user.type(screen.getByRole("textbox", { name: "Họ tên" }), "Lan");
    await user.type(screen.getByRole("textbox", { name: "Email" }), "lan@thichhoc.com");
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));
    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith({
        name: "Lan",
        email: "lan@thichhoc.com",
      }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("async rules run on blur, show 'Đang kiểm tra…', and the submit waits for them", async () => {
    const user = userEvent.setup();
    let release!: (msg: string | undefined) => void;
    const check = vi.fn(() => new Promise<string | undefined>((r) => (release = r)));
    const onFinish = vi.fn();
    render(
      <Form initialValues={{ user: "" }} onFinish={onFinish}>
        <FormField name="user" rules={[{ validate: check }]}>
          <TextField label="Tên đăng nhập" />
        </FormField>
        <Button type="submit">Gửi</Button>
      </Form>,
    );
    const input = screen.getByRole("textbox", { name: "Tên đăng nhập" });
    await user.type(input, "lan");
    expect(check).not.toHaveBeenCalled(); // not on every keystroke
    await user.tab();
    expect(check).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Đang kiểm tra…")).toBeInTheDocument();
    await act(async () => release("Tên này đã có người dùng"));
    expect(await screen.findByText("Tên này đã có người dùng")).toBeInTheDocument();
    expect(screen.queryByText("Đang kiểm tra…")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Gửi" }));
    await act(async () => release(undefined));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ user: "lan" }));
  });

  it("validateOn='submit' stays quiet until the first submit", async () => {
    const user = userEvent.setup();
    render(
      <Form initialValues={{ code: "" }} onFinish={() => {}} validateOn="submit">
        <FormField name="code" required>
          <TextField label="Mã lớp" />
        </FormField>
        <Button type="submit">Vào lớp</Button>
      </Form>,
    );
    await user.click(screen.getByRole("textbox", { name: "Mã lớp" }));
    await user.tab();
    expect(screen.queryByText("Mã lớp không được để trống")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Vào lớp" }));
    expect(await screen.findAllByText("Mã lớp không được để trống")).toHaveLength(2); // field + summary
  });

  it("dependencies: the confirmation re-checks when the password changes", async () => {
    const user = userEvent.setup();
    render(
      <Form initialValues={{ pw: "", again: "" }} onFinish={() => {}}>
        <FormField name="pw">
          <TextField label="Mật khẩu" />
        </FormField>
        <FormField
          name="again"
          dependencies={["pw"]}
          rules={[
            {
              validate: (v, all) => (v !== all.pw ? "Hai mật khẩu chưa khớp" : undefined),
            },
          ]}
        >
          <TextField label="Nhập lại" />
        </FormField>
      </Form>,
    );
    await user.type(screen.getByRole("textbox", { name: "Mật khẩu" }), "abc");
    await user.type(screen.getByRole("textbox", { name: "Nhập lại" }), "abd");
    await user.tab();
    expect(await screen.findByText("Hai mật khẩu chưa khớp")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Mật khẩu" }), "{Backspace}d");
    await waitFor(() => expect(screen.queryByText("Hai mật khẩu chưa khớp")).not.toBeInTheDocument());
  });

  it("a field shown by useWatch counts only while it is on the page", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    function Role() {
      const form = useForm();
      const role = useWatch<boolean>("teacher", form);
      return (
        <Form form={form} initialValues={{ teacher: false, school: "" }} onFinish={onFinish}>
          <FormField name="teacher">
            <Checkbox label="Tôi là giáo viên" />
          </FormField>
          {role && (
            <FormField name="school" required>
              <TextField label="Trường" />
            </FormField>
          )}
          <Button type="submit">Lưu</Button>
        </Form>
      );
    }
    render(<Role />);
    expect(screen.queryByRole("textbox", { name: "Trường" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Tôi là giáo viên" }));
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await screen.findAllByText("Trường không được để trống")).toHaveLength(2);
    await user.click(screen.getByRole("checkbox", { name: "Tôi là giáo viên" }));
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ teacher: false }));
  });

  it("a required Checkbox shows its error under itself (FormField draws it)", async () => {
    const user = userEvent.setup();
    render(
      <Form initialValues={{ agree: false }} onFinish={() => {}} errorSummary={false}>
        <FormField name="agree" rules={[{ required: true, message: "Hãy đồng ý điều khoản" }]}>
          <Checkbox label="Tôi đồng ý với điều khoản" />
        </FormField>
        <Button type="submit">Tiếp tục</Button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
    expect(await screen.findByText("Hãy đồng ý điều khoản")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Tôi đồng ý với điều khoản" }));
    expect(screen.queryByText("Hãy đồng ý điều khoản")).not.toBeInTheDocument();
  });

  it("wires a plain input and a render function: real label, described by hint and error", async () => {
    const user = userEvent.setup();
    render(
      <Form initialValues={{ city: "", note: "" }} onFinish={() => {}}>
        <FormField name="city" label="Thành phố" hint="Nơi bạn đang sống" required>
          <input />
        </FormField>
        <FormField name="note" label="Ghi chú">
          {(f) => (
            <textarea {...f.controlProps} value={String(f.value ?? "")} onChange={(e) => f.onChange(e.target.value)} />
          )}
        </FormField>
      </Form>,
    );
    const city = screen.getByRole("textbox", { name: /Thành phố/ });
    expect(city).toHaveAccessibleDescription("Nơi bạn đang sống");
    expect(city).toHaveAttribute("aria-required", "true");
    await user.click(city);
    await user.tab();
    expect(city).toHaveAccessibleDescription("Thành phố không được để trống");
    await user.type(screen.getByRole("textbox", { name: "Ghi chú" }), "Gần trường");
    expect(screen.getByRole("textbox", { name: "Ghi chú" })).toHaveValue("Gần trường");
  });

  it("without state (react-hook-form drives it) the fields are visual: an error from outside shows", () => {
    render(
      <Form onSubmit={(e) => e.preventDefault()} errors={[{ name: "email", message: "Email đã được dùng" }]}>
        <FormField name="email" error="Email đã được dùng">
          <TextField label="Email" value="lan@thichhoc.com" onValueChange={() => {}} />
        </FormField>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("lan@thichhoc.com");
    expect(screen.getAllByText("Email đã được dùng")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Email đã được dùng" })).toHaveAttribute(
      "href",
      expect.stringMatching(/#.+-email$/),
    );
  });

  it("disabled and read-only forms reach every field", () => {
    const { rerender } = render(
      <Form initialValues={{ name: "Lan" }} disabled>
        <FormField name="name">
          <TextField label="Họ tên" />
        </FormField>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "Họ tên" })).toBeDisabled();
    rerender(
      <Form initialValues={{ name: "Lan" }} readOnly>
        <FormField name="name">
          <TextField label="Họ tên" />
        </FormField>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "Họ tên" })).toHaveAttribute("readonly");
  });

  it("requiredMark='optional' marks the other fields; the tooltip button is named after the label", () => {
    render(
      <Form initialValues={{}} requiredMark="optional">
        <FormField name="a" required>
          <TextField label="Họ tên" />
        </FormField>
        <FormField name="b" tooltip="Tên bạn bè hay gọi">
          <TextField label="Biệt danh" />
        </FormField>
      </Form>,
    );
    expect(screen.getAllByText("(không bắt buộc)")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Giải thích thêm về Biệt danh" })).toBeInTheDocument();
  });

  it("reset puts the initial values back and clears errors", async () => {
    const user = userEvent.setup();
    const form = { current: null as FormInstance | null };
    function Host() {
      form.current = useForm();
      return <Signup form={form.current} initialValues={{ name: "Lan", email: "" }} />;
    }
    render(<Host />);
    const name = screen.getByRole("textbox", { name: "Họ tên" });
    await user.clear(name);
    await user.tab();
    expect(await screen.findByText("Họ tên không được để trống")).toBeInTheDocument();
    act(() => form.current!.reset());
    expect(screen.getByRole("textbox", { name: "Họ tên" })).toHaveValue("Lan");
    expect(screen.queryByText("Họ tên không được để trống")).not.toBeInTheDocument();
    act(() => form.current!.setError("email", "Email đã được dùng"));
    expect(screen.getByText("Email đã được dùng")).toBeInTheDocument();
  });

  it("English messages follow the ThemeProvider locale", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Signup />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));
    expect(await screen.findByText("2 fields need fixing")).toBeInTheDocument();
    expect(screen.getAllByText("Email is required")).toHaveLength(2);
  });
});

describe("FormList", () => {
  function Choices({ onFinish = () => {} }: { onFinish?: (v: FormValues) => unknown }) {
    return (
      <Form initialValues={{ choices: [{ text: "Hà Nội" }, { text: "Huế" }] }} onFinish={onFinish}>
        <FormList
          name="choices"
          label="Đáp án"
          min={1}
          max={3}
          rowLabel={(i) => `Đáp án ${i + 1}`}
          addLabel="Thêm đáp án"
        >
          {(row) => (
            <FormField name={row.name("text")} required>
              <TextField label={row.label} />
            </FormField>
          )}
        </FormList>
        <Button type="submit">Lưu</Button>
      </Form>
    );
  }

  const values = () => screen.getAllByRole("textbox").map((i) => (i as HTMLInputElement).value);

  it("adds a row and focuses its first field; stops at max", async () => {
    const user = userEvent.setup();
    render(<Choices />);
    await user.click(screen.getByRole("button", { name: "Thêm đáp án" }));
    expect(values()).toEqual(["Hà Nội", "Huế", ""]);
    expect(screen.getByRole("textbox", { name: "Đáp án 3" })).toHaveFocus();
    expect(screen.getByText("Đã thêm Đáp án 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thêm đáp án" })).toBeDisabled();
  });

  it("moves rows with their values and keeps focus on the moved row", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Choices onFinish={onFinish} />);
    expect(screen.getByRole("button", { name: "Chuyển Đáp án 1 lên" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Chuyển Đáp án 1 xuống" }));
    expect(values()).toEqual(["Huế", "Hà Nội"]);
    // Hà Nội is now row 2: its down button is off, so focus moved to its up button
    expect(screen.getByRole("button", { name: "Chuyển Đáp án 2 lên" })).toHaveFocus();
    expect(screen.getByText("Đã chuyển Đáp án 1 đến vị trí 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith({
        choices: [{ text: "Huế" }, { text: "Hà Nội" }],
      }),
    );
  });

  it("removes a row; an error stays with the row it belongs to; min keeps the last row", async () => {
    const user = userEvent.setup();
    render(<Choices />);
    await user.clear(screen.getByRole("textbox", { name: "Đáp án 2" }));
    await user.tab();
    expect(await screen.findByText("Đáp án 2 không được để trống")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chuyển Đáp án 2 lên" }));
    // the empty row is first now and carries its error with it
    expect(screen.getByRole("textbox", { name: "Đáp án 1" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: "Đáp án 2" })).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Xoá Đáp án 1" }));
    expect(values()).toEqual(["Hà Nội"]);
    expect(screen.getByText("Đã xoá Đáp án 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xoá Đáp án 1" })).toBeDisabled();
  });

  it("controlled rows call back instead of changing values (useFieldArray)", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onMove = vi.fn();
    const onRemove = vi.fn();
    render(
      <FormList name="students" label="Học sinh" keys={["a", "b"]} onAdd={onAdd} onMove={onMove} onRemove={onRemove}>
        {(row) => <span>{row.name("name")}</span>}
      </FormList>,
    );
    expect(screen.getByText("students.1.name")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chuyển dòng 2 lên" }));
    expect(onMove).toHaveBeenCalledWith(1, 0);
    await user.click(screen.getByRole("button", { name: "Xoá dòng 1" }));
    expect(onRemove).toHaveBeenCalledWith(0);
    await user.click(screen.getByRole("button", { name: "Thêm dòng" }));
    expect(onAdd).toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Học sinh" })).toBeInTheDocument();
  });
});

describe("layouts", () => {
  it.each(["vertical", "horizontal", "inline"] as const)("%s keeps label → input wiring", (layout) => {
    render(
      <Form layout={layout} initialValues={{ q: "" }}>
        <FormField name="q">
          <TextField label="Từ khoá" />
        </FormField>
        <FormActions>
          <Button type="submit">Lọc</Button>
        </FormActions>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "Từ khoá" })).toBeInTheDocument();
  });
});

describe("rendering", () => {
  it("typing in one field re-renders that field only", async () => {
    const user = userEvent.setup();
    const renders: Record<string, number> = { a: 0, b: 0 };
    function Counted({ id, ...props }: { id: "a" | "b" } & Record<string, unknown>) {
      renders[id]!++;
      return <TextField label={id} {...props} />;
    }
    render(
      <Form initialValues={{ a: "", b: "" }} onFinish={() => {}}>
        <FormField name="a">
          <Counted id="a" />
        </FormField>
        <FormField name="b">
          <Counted id="b" />
        </FormField>
      </Form>,
    );
    const before = renders.b;
    await user.type(screen.getByRole("textbox", { name: "a" }), "xyz");
    expect(renders.a).toBeGreaterThan(3);
    expect(renders.b).toBe(before);
  });
});
