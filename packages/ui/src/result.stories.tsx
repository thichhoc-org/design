import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Result } from "./result";

const meta = {
  title: "Feedback/Result",
  component: Result,
  args: {
    status: "success",
    title: "Đã nộp bài",
    body: "Thầy cô sẽ chấm trong 2 ngày. Em sẽ nhận được thông báo khi có điểm.",
    actions: (
      <>
        <Button variant="secondary">Xem bài đã nộp</Button>
        <Button>Về trang chủ</Button>
      </>
    ),
  },
  argTypes: {
    status: {
      control: "select",
      options: ["success", "info", "warning", "error", "forbidden", "notFound", "serverError"],
    },
  },
} satisfies Meta<typeof Result>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ErrorPages: Story = {
  render: () => (
    <div className="grid gap-6 md:grid-cols-3">
      <Result status="forbidden" headingLevel={2} actions={<Button size="sm">Đăng nhập</Button>} />
      <Result status="notFound" headingLevel={2} actions={<Button size="sm">Về trang chủ</Button>} />
      <Result status="serverError" headingLevel={2} actions={<Button size="sm" variant="secondary">Thử lại</Button>} />
    </div>
  ),
};

export const AllStatuses: Story = {
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <Result status="success" headingLevel={2} title="Thanh toán thành công" />
      <Result status="info" headingLevel={2} title="Lớp đang chờ duyệt" />
      <Result status="warning" headingLevel={2} title="Bài nộp muộn" />
      <Result status="error" headingLevel={2} title="Không nộp được bài" />
    </div>
  ),
};
