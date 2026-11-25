import type { Meta, StoryObj } from "@storybook/react-vite";

import { TextLink } from "./text-link";

const meta = {
  title: "Actions/TextLink",
  component: TextLink,
  args: { children: "Xem tất cả khoá học", href: "#", tone: "accent" },
  argTypes: { tone: { control: "inline-radio", options: ["accent", "ink"] } },
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InText: Story = {
  render: () => (
    <div className="flex max-w-reader flex-col gap-4">
      <p className="text-reading text-ink-soft">
        Bạn có thể đổi gói bất cứ lúc nào trong <TextLink href="#">Cài đặt tài khoản</TextLink>. Chi tiết về hoàn tiền nằm ở{" "}
        <TextLink href="https://thichhoc.com/refund-policy" external>
          chính sách hoàn tiền
        </TextLink>
        .
      </p>
      <p className="text-small text-ink-faint">
        <TextLink href="#" tone="ink">
          Điều khoản
        </TextLink>{" "}
        ·{" "}
        <TextLink href="#" tone="ink">
          Quyền riêng tư
        </TextLink>
      </p>
    </div>
  ),
};
