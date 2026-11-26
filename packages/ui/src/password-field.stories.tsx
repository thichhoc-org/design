import type { Meta, StoryObj } from "@storybook/react-vite";

import { PasswordField } from "./password-field";

const meta = {
  title: "Inputs/PasswordField",
  component: PasswordField,
  args: { label: "Mật khẩu" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof PasswordField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignIn: Story = {};

export const NewPassword: Story = {
  args: { label: "Mật khẩu mới", showStrength: true, hint: "Ít nhất 8 ký tự, nên có chữ hoa, số và ký hiệu" },
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <PasswordField label="Mật khẩu" defaultValue="bimat123" defaultVisible />
      <PasswordField label="Mật khẩu mới" showStrength defaultValue="Hoc-sinh-gioi-2026!" />
      <PasswordField label="Mật khẩu" defaultValue="sai" error="Mật khẩu chưa đúng" />
      <PasswordField label="Mật khẩu" defaultValue="khoa" disabled />
    </div>
  ),
};
