import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { downloadQrCode } from "./qr";
import { QRCode } from "./qr-code";

const value = "https://thichhoc.com/lop/7a";

const meta = {
  title: "Data display/QRCode",
  component: QRCode,
  args: { value },
} satisfies Meta<typeof QRCode>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The daisy from @thichhoc-org/brand in the centre, error correction H. Stays dark on light in the dark scheme. */
export const Default: Story = {};

export const WithDownload: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-3">
      <QRCode {...args} />
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => void downloadQrCode(value, { format: "png" })}>
          Tải PNG
        </Button>
        <Button size="sm" variant="secondary" onClick={() => void downloadQrCode(value, { format: "svg" })}>
          Tải SVG
        </Button>
      </div>
    </div>
  ),
};

export const Loading: Story = { args: { status: "loading" } };

export const Expired: Story = { args: { status: "expired", onRefresh: () => undefined } };

export const WithoutLogo: Story = { args: { logo: false, size: 96 } };
