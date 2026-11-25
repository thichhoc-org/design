import type { Meta, StoryObj } from "@storybook/react-vite";

import { useDialog } from "./app-provider";
import { Banner } from "./banner";
import { Button } from "./button";
import { ListRow } from "./list-row";
import { Spinner } from "./spinner";
import { TextField } from "./text-field";
import { toast } from "./toast";
import { ThemeProvider } from "./theme-provider";

const meta = {
  title: "Foundations/ThemeProvider",
  component: ThemeProvider,
  parameters: {
    docs: {
      description: {
        component:
          "Scheme, density and locale come from the toolbar (the preview mounts AppProvider). The stories below nest a scoped provider to compare.",
      },
    },
  },
} satisfies Meta<typeof ThemeProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function Sample() {
  return (
    <div className="flex max-w-app flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Nhỏ</Button>
        <Button>Vừa</Button>
        <Button size="lg">Lớn</Button>
        <Spinner />
      </div>
      <TextField label="Tên lớp" hint="Ví dụ: 7A" />
      <ListRow title="Nguyễn Lan Anh" subtitle="lananh@thichhoc.com" chevron onClick={() => {}} />
      <Banner title="Có bài học mới" onDismiss={() => {}} />
    </div>
  );
}

/** Comfortable beside a nested compact provider. */
export const Density: Story = {
  render: () => (
    <div className="grid gap-8 sm:grid-cols-2">
      <Sample />
      <ThemeProvider density="compact">
        <Sample />
      </ThemeProvider>
    </div>
  ),
};

/** Vietnamese beside a nested English provider: close buttons, spinner label. */
export const Locale: Story = {
  render: () => (
    <div className="grid gap-8 sm:grid-cols-2">
      <Sample />
      <ThemeProvider locale="en">
        <Sample />
      </ThemeProvider>
    </div>
  ),
};

function Imperative() {
  const dialog = useDialog();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="danger"
        onClick={async () => {
          if (await dialog.confirm({ title: "Xoá lớp 7A?", body: "Không hoàn tác được.", confirmLabel: "Xoá lớp", danger: true })) {
            toast({ message: "Đã xoá lớp", tone: "success" });
          }
        }}
      >
        Xoá lớp
      </Button>
      <Button variant="secondary" onClick={() => void dialog.alert({ title: "Đã lưu bài làm" })}>
        Thông báo
      </Button>
    </div>
  );
}

/** useDialog() and toast(), hosted by AppProvider. */
export const AppProviderHosts: Story = { render: () => <Imperative /> };
