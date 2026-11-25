import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { IconButton } from "./icon-button";
import { InfoIcon } from "./icons";
import { Popover } from "./popover";
import { TextLink } from "./text-link";

const meta = {
  title: "Overlays/Popover",
  component: Popover,
  args: {
    title: "Điểm chuyên cần",
    content: (
      <>
        Tính trên số buổi có mặt trong học kỳ. Vắng có phép không bị trừ.{" "}
        <TextLink href="#">Xem quy chế</TextLink>
      </>
    ),
    children: <Button variant="ghost">Cách tính</Button>,
  },
  decorators: [(Story) => <div className="flex min-h-72 items-start justify-center pt-8">{Story()}</div>],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Click: Story = {};

/** Opens after 500 ms of hover; a click, tap or Enter still opens it. */
export const Hover: Story = {
  args: {
    trigger: "hover",
    title: undefined,
    label: "Giải thích",
    content: "Điểm trung bình môn, làm tròn đến một chữ số thập phân.",
    children: <IconButton icon={<InfoIcon />} label="Giải thích" />,
  },
};

export const Open: Story = { args: { defaultOpen: true } };
