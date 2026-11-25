import type { Meta, StoryObj } from "@storybook/react-vite";
import { BookOpen, House, Settings, Users } from "lucide-react";

import { AppShell } from "./app-shell";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Card } from "./card";
import { Grid, GridItem } from "./grid";
import { PageHeader } from "./page-header";
import { TextLink } from "./text-link";

const meta = {
  title: "Layout/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  args: { children: null, width: "page" },
  argTypes: { width: { control: "inline-radio", options: ["page", "reader", "app"] } },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

const Brand = () => <span className="font-display text-h3 text-ink">thichhoc</span>;

const Page = () => (
  <div className="flex flex-col gap-8">
    <PageHeader
      title="Lớp học của tôi"
      description="Mọi lớp bạn đang dạy, năm học 2026–2027."
      actions={<Button>Tạo lớp</Button>}
    />
    <Grid>
      {["Toán 9A", "Toán 9B", "Toán 8C", "Đại số nâng cao"].map((c) => (
        <GridItem key={c} span={{ base: 12, md: 6, xl: 4 }}>
          <Card interactive>
            <p className="text-title text-ink">{c}</p>
            <p className="text-small text-ink-faint">32 học sinh</p>
          </Card>
        </GridItem>
      ))}
    </Grid>
  </div>
);

/** An app: side nav from lg (collapsible), bottom bar below it. Resize the canvas to see both. */
export const App: Story = {
  render: (args) => (
    <AppShell
      {...args}
      brand={<Brand />}
      actions={<Avatar name="Nguyễn Lan Anh" size="sm" />}
      nav={[
        { label: "Trang chủ", icon: <House />, href: "#" },
        { label: "Lớp học", icon: <Users />, href: "#", current: true },
        { label: "Bài giảng", icon: <BookOpen />, href: "#" },
        { label: "Cài đặt", icon: <Settings />, href: "#" },
      ]}
    >
      <Page />
    </AppShell>
  ),
};

/** A site: header links, page-width content, footer. The title's edge is the logo's edge. */
export const Site: Story = {
  render: (args) => (
    <AppShell
      {...args}
      brand={<Brand />}
      actions={
        <>
          <TextLink href="#" tone="ink" className="max-sm:hidden">
            Sản phẩm
          </TextLink>
          <Button size="sm" href="#">
            Liên hệ
          </Button>
        </>
      }
      footer={<p className="text-small text-ink-faint">© 2026 Công ty TNHH Thích Học</p>}
    >
      <PageHeader title="Tuyển dụng" description="Cùng làm sản phẩm học tập cho người Việt." />
    </AppShell>
  ),
};

export const Reader: Story = {
  ...Site,
  args: { children: null, width: "reader" },
};
