import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Controller, useFieldArray, useForm as useHookForm } from "react-hook-form";

import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { CheckboxGroup } from "./checkbox-group";
import { Form, FormActions, FormField, useForm, useFormState, useWatch, type FormLayout } from "./form";
import { FormList } from "./form-list";
import type { FormError, FormValues } from "./form-store";
import { NumberField } from "./number-field";
import { PasswordField } from "./password-field";
import { RadioGroup } from "./radio-group";
import { Select } from "./select";
import { TextField } from "./text-field";

const meta = {
  title: "Form/Form",
  component: Form,
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Form>;

export default meta;
type Story = StoryObj<typeof meta>;

const grades = [
  { value: "6", label: "Lớp 6" },
  { value: "7", label: "Lớp 7" },
  { value: "8", label: "Lớp 8" },
  { value: "9", label: "Lớp 9" },
];

/** Shows what `onFinish` received. */
function Submitted({ values }: { values: FormValues | null }) {
  if (!values) return null;
  return <pre className="mt-4 rounded-md bg-paper-shade p-3 text-small">{JSON.stringify(values, null, 2)}</pre>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const taken = ["lan", "minh", "admin"];

/**
 * Sign-up: required and optional fields, sync and async rules, a confirmation that depends on the password. Submit
 * it empty to see the summary at the top and the scroll to the first error.
 */
export const Validation: Story = {
  render: function Render() {
    const [done, setDone] = useState<FormValues | null>(null);
    return (
      <>
        <Form
          initialValues={{
            name: "",
            user: "",
            email: "",
            password: "",
            again: "",
            grade: null,
            agree: false,
          }}
          onFinish={async (v) => {
            await wait(600);
            setDone(v);
          }}
        >
          <FormField name="name" required rules={[{ min: 2, whitespace: true }]}>
            <TextField label="Họ và tên" autoComplete="name" />
          </FormField>
          <FormField
            name="user"
            required
            hint="Chữ thường và số, 3–20 ký tự"
            tooltip="Tên này hiện trên bảng xếp hạng của lớp. Không đổi được sau khi tạo."
            rules={[
              {
                pattern: /^[a-z0-9]{3,20}$/,
                message: "Chỉ dùng chữ thường và số, 3–20 ký tự",
              },
              {
                validate: async (v) => {
                  await wait(700);
                  return taken.includes(String(v)) ? "Tên này đã có người dùng" : undefined;
                },
              },
            ]}
          >
            <TextField label="Tên đăng nhập" autoComplete="username" />
          </FormField>
          <FormField name="email" required rules={[{ type: "email" }]} extra="Ví dụ: lan@thichhoc.com">
            <TextField label="Email" type="email" autoComplete="email" />
          </FormField>
          <FormField name="password" required rules={[{ min: 8 }]}>
            <PasswordField label="Mật khẩu" showStrength autoComplete="new-password" />
          </FormField>
          <FormField
            name="again"
            required
            dependencies={["password"]}
            rules={[
              {
                validate: (v, all) => (v !== all.password ? "Hai mật khẩu chưa khớp" : undefined),
              },
            ]}
          >
            <PasswordField label="Nhập lại mật khẩu" autoComplete="new-password" />
          </FormField>
          <FormField name="grade" required>
            <Select label="Lớp" options={grades} placeholder="Chọn lớp" />
          </FormField>
          <FormField name="agree" rules={[{ required: true, message: "Hãy đồng ý điều khoản để tiếp tục" }]}>
            <Checkbox label="Tôi đồng ý với điều khoản sử dụng" />
          </FormField>
          <FormActions>
            <SubmitButton>Tạo tài khoản</SubmitButton>
            <Button type="reset" variant="ghost">
              Nhập lại
            </Button>
          </FormActions>
        </Form>
        <Submitted values={done} />
      </>
    );
  },
};

/** A submit button that spins while `onFinish` runs. */
function SubmitButton({ children }: { children: string }) {
  const { submitting } = useFormState();
  return (
    <Button type="submit" loading={submitting}>
      {children}
    </Button>
  );
}

/** The three layouts and the required-mark styles. */
export const Layouts: Story = {
  render: function Render() {
    const [layout, setLayout] = useState<FormLayout>("horizontal");
    const [mark, setMark] = useState<"required" | "optional" | "hidden">("required");
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-6">
          <RadioGroup
            label="Bố cục"
            layout="buttons"
            size="sm"
            value={layout}
            onValueChange={(v) => setLayout(v as FormLayout)}
            options={[
              { value: "vertical", label: "Dọc" },
              { value: "horizontal", label: "Ngang" },
              { value: "inline", label: "Một hàng" },
            ]}
          />
          <RadioGroup
            label="Đánh dấu"
            layout="buttons"
            size="sm"
            value={mark}
            onValueChange={(v) => setMark(v as typeof mark)}
            options={[
              { value: "required", label: "Bắt buộc *" },
              { value: "optional", label: "Không bắt buộc" },
              { value: "hidden", label: "Ẩn" },
            ]}
          />
        </div>
        <Form layout={layout} requiredMark={mark} initialValues={{ q: "", grade: null, size: 30 }} onFinish={() => {}}>
          <FormField name="q" required>
            <TextField label="Tên lớp" placeholder="7A1" />
          </FormField>
          <FormField name="grade">
            <Select label="Khối" options={grades} placeholder="Tất cả" />
          </FormField>
          <FormField name="size" rules={[{ min: 1, max: 60 }]}>
            <NumberField label="Sĩ số" min={1} max={60} />
          </FormField>
          <FormActions>
            <Button type="submit">Lưu</Button>
          </FormActions>
        </Form>
      </div>
    );
  },
};

/** A whole form disabled, and one read-only for looking over before sending. */
export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {(["disabled", "readOnly"] as const).map((state) => (
        <Form
          key={state}
          {...{ [state]: true }}
          initialValues={{
            name: "Nguyễn Lan Anh",
            grade: "7",
            subjects: ["toan", "anh"],
          }}
        >
          <FormField name="name">
            <TextField label="Họ và tên" />
          </FormField>
          <FormField name="grade">
            <Select label="Lớp" options={grades} />
          </FormField>
          <FormField name="subjects">
            <CheckboxGroup
              label="Môn học"
              options={[
                { value: "toan", label: "Toán" },
                { value: "van", label: "Ngữ văn" },
                { value: "anh", label: "Tiếng Anh" },
              ]}
            />
          </FormField>
        </Form>
      ))}
    </div>
  ),
};

/** FormList: answer choices to add, remove and reorder; a list rule asks for at least two. */
export const DynamicRows: Story = {
  render: function Render() {
    const [done, setDone] = useState<FormValues | null>(null);
    return (
      <>
        <Form
          initialValues={{
            question: "Thủ đô của Việt Nam là?",
            choices: [{ text: "Hà Nội" }, { text: "Huế" }],
          }}
          onFinish={setDone}
        >
          <FormField name="question" required>
            <TextField label="Câu hỏi" multiline autosize rows={2} />
          </FormField>
          <FormList
            name="choices"
            label="Đáp án"
            hint="Kéo lên xuống bằng các nút mũi tên. Tối đa 6 đáp án."
            min={1}
            max={6}
            rules={[{ min: 2, message: "Cần ít nhất 2 đáp án" }]}
            rowLabel={(i) => `Đáp án ${String.fromCharCode(65 + i)}`}
            addLabel="Thêm đáp án"
            newItem={() => ({ text: "" })}
          >
            {(row) => (
              <FormField name={row.name("text")} required>
                <TextField label={row.label} />
              </FormField>
            )}
          </FormList>
          <FormActions>
            <Button type="submit">Lưu câu hỏi</Button>
          </FormActions>
        </Form>
        <Submitted values={done} />
      </>
    );
  },
};

/** Dependencies: a field that appears for one answer, and options that follow another field. */
export const Dependencies: Story = {
  render: function Render() {
    const form = useForm();
    const role = useWatch<string | null>("role", form);
    const grade = useWatch<string | null>("grade", form);
    const [done, setDone] = useState<FormValues | null>(null);
    return (
      <>
        <Form
          form={form}
          initialValues={{
            role: "student",
            grade: null,
            klass: null,
            school: "",
          }}
          onValuesChange={(changed) => changed.name === "grade" && form.setValues({ klass: null })}
          onFinish={setDone}
        >
          <FormField name="role">
            <RadioGroup
              label="Bạn là"
              layout="buttons"
              options={[
                { value: "student", label: "Học sinh" },
                { value: "teacher", label: "Giáo viên" },
              ]}
            />
          </FormField>
          {role === "teacher" && (
            <FormField name="school" required>
              <TextField label="Trường đang dạy" />
            </FormField>
          )}
          <FormField name="grade" required>
            <Select label="Khối" options={grades} placeholder="Chọn khối" />
          </FormField>
          <FormField
            name="klass"
            required
            dependencies={["grade"]}
            hint={grade ? undefined : "Chọn khối trước"}
            disabled={!grade}
          >
            <Select
              label="Lớp"
              key={grade ?? ""}
              placeholder="Chọn lớp"
              options={
                grade
                  ? ["A1", "A2", "A3"].map((c) => ({
                      value: grade + c,
                      label: grade + c,
                    }))
                  : []
              }
            />
          </FormField>
          <FormActions>
            <Button type="submit">Tiếp tục</Button>
          </FormActions>
        </Form>
        <Submitted values={done} />
      </>
    );
  },
};

/**
 * The same visual components driven by react-hook-form instead of our state: the Form keeps no state (no `form`,
 * `initialValues` or `onFinish`), FormField shows the errors react-hook-form found, the summary gets them through
 * `errors`, and FormList takes `useFieldArray`'s rows as `keys`.
 */
export const WithReactHookForm: Story = {
  render: function Render() {
    const { control, register, handleSubmit, formState } = useHookForm({
      defaultValues: { name: "", grade: "", students: [{ name: "" }] },
      mode: "onBlur",
    });
    const rows = useFieldArray({ control, name: "students" });
    const [done, setDone] = useState<FormValues | null>(null);
    const e = formState.errors;
    const summary: FormError[] = [
      e.name && { name: "name", message: e.name.message ?? "" },
      e.grade && { name: "grade", message: e.grade.message ?? "" },
      ...rows.fields.map((_, i) => {
        const m = e.students?.[i]?.name?.message;
        return m ? { name: `students.${i}.name`, message: m } : null;
      }),
    ].filter((x): x is FormError => !!x);
    return (
      <>
        <Form onSubmit={handleSubmit(setDone)} errors={formState.submitCount > 0 ? summary : []}>
          <FormField name="name" required error={e.name?.message}>
            <TextField label="Tên lớp" {...register("name", { required: "Tên lớp không được để trống" })} />
          </FormField>
          <Controller
            control={control}
            name="grade"
            rules={{ required: "Hãy chọn khối" }}
            render={({ field, fieldState }) => (
              <FormField name="grade" required error={fieldState.error?.message}>
                <Select
                  label="Khối"
                  options={grades}
                  value={field.value || null}
                  onValueChange={field.onChange}
                  placeholder="Chọn khối"
                />
              </FormField>
            )}
          />
          <FormList
            name="students"
            label="Học sinh"
            keys={rows.fields.map((f) => f.id)}
            onAdd={() => rows.append({ name: "" })}
            onRemove={rows.remove}
            onMove={rows.swap}
            min={1}
            rowLabel={(i) => `học sinh ${i + 1}`}
          >
            {(row) => (
              <FormField name={row.name("name")} required error={e.students?.[row.index]?.name?.message}>
                <TextField
                  label={`Học sinh ${row.index + 1}`}
                  {...register(`students.${row.index}.name`, {
                    required: "Nhập tên học sinh",
                  })}
                />
              </FormField>
            )}
          </FormList>
          <FormActions>
            <Button type="submit">Tạo lớp</Button>
          </FormActions>
        </Form>
        <Submitted values={done} />
      </>
    );
  },
};
