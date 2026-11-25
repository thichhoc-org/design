import type { Meta, StoryObj } from "@storybook/react-vite";

import { Breadcrumb } from "./breadcrumb";
import { Button } from "./button";
import { PageHeader } from "./page-header";

const items = [
  { label: "Trang chủ", href: "#" },
  { label: "Lớp học", href: "#" },
  { label: "Lớp 9A", href: "#" },
  { label: "Toán — Phân số và số thập phân" },
];

const meta = {
  title: "Navigation/Breadcrumb",
  component: Breadcrumb,
  args: { items, collapse: "auto" },
  argTypes: { collapse: { control: "inline-radio", options: ["auto", "always", "never"] } },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Collapsed: Story = { args: { collapse: "always" } };

/** The trail in PageHeader's breadcrumb slot — its usual home. */
export const InPageHeader: Story = {
  render: (args) => (
    <PageHeader
      breadcrumb={<Breadcrumb {...args} />}
      title="Toán — Phân số và số thập phân"
      description="12 bài · 32 học sinh đang học"
      actions={<Button>Giao bài</Button>}
    />
  ),
};
