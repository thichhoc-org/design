import { lockupSvg, ogCardSvg, roundedSvg } from "@thichhoc-org/brand";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Image, ImageGallery } from "./image";

const uri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const og = uri(ogCardSvg());

const meta = {
  title: "Data display/Image",
  component: Image,
  args: { src: og, alt: "Thẻ giới thiệu thichhoc.com", ratio: 1200 / 630, width: 360 },
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Click or Enter opens the viewer: zoom (+ −), rotate (R), reset (0), Esc. */
export const Preview: Story = { args: { preview: true } };

export const Error: Story = { args: { src: "/khong-co.jpg", alt: "Ảnh lớp 7A" } };

export const Fallback: Story = { args: { src: "/khong-co.jpg", alt: "Ảnh lớp 7A", fallback: uri(roundedSvg(256)), fit: "contain" } };

/** Never finishes loading, to show the shimmer. */
export const Loading: Story = { args: { src: "data:image/png;base64,", alt: "Đang tải" } };

export const Gallery: Story = {
  render: () => (
    <div className="max-w-reader">
      <ImageGallery
        images={[
          { src: og, alt: "Thẻ giới thiệu thichhoc.com" },
          { src: uri(roundedSvg(512)), alt: "Biểu tượng bông cúc" },
          { src: uri(lockupSvg({ height: 200 })), alt: "Logo thichhoc.com" },
        ]}
      />
    </div>
  ),
};
