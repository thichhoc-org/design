import type { Meta, StoryObj } from "@storybook/react-vite";

import { Banner } from "./banner";
import { Button } from "./button";
import { TextLink } from "./text-link";

const meta = {
  title: "Feedback/Banner",
  component: Banner,
  args: { tone: "info", title: "Có bài học mới", body: "Bài 7: Phân số thập phân vừa được thêm vào khoá Toán lớp 6." },
  argTypes: { tone: { control: "inline-radio", options: ["info", "success", "warning", "danger"] } },
  decorators: [(Story) => <div className="max-w-reader">{Story()}</div>],
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Banner tone="info" title="Có bài học mới" body="Bài 7: Phân số thập phân vừa được thêm vào." onDismiss={() => {}} />
      <Banner tone="success" title="Đã gia hạn gói Cả năm" body="Gói của bạn có hiệu lực đến 25/11/2027." />
      <Banner
        tone="warning"
        title="Gói học sắp hết hạn"
        body="Còn 3 ngày. Gia hạn để không mất tiến độ."
        action={<Button size="sm">Gia hạn</Button>}
      />
      <Banner
        tone="danger"
        title="Thanh toán không thành công"
        body={
          <>
            Thẻ đã hết hạn. <TextLink href="#">Cập nhật thẻ</TextLink>
          </>
        }
      />
    </div>
  ),
};
