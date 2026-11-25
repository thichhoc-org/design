import { lockupSvg, ogCardSvg, roundedSvg } from "@thichhoc-org/brand";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Carousel } from "./carousel";

const uri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const slides = [
  <img key="og" src={uri(ogCardSvg())} alt="Thẻ giới thiệu thichhoc.com" />,
  <div key="lockup" className="grid size-full place-items-center bg-paper-shade">
    <img src={uri(lockupSvg({ height: 96 }))} alt="Logo thichhoc.com" className="h-24 w-auto" />
  </div>,
  <div key="tile" className="grid size-full place-items-center bg-accent-soft">
    <img src={uri(roundedSvg(160))} alt="Biểu tượng bông cúc" className="size-40" />
  </div>,
];

const meta = {
  title: "Data display/Carousel",
  component: Carousel,
  args: { label: "Giới thiệu thichhoc", aspectRatio: 1200 / 630, children: slides },
  decorators: [(Story) => <div className="max-w-reader">{Story()}</div>],
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Pauses on hover, on focus and with the pause button; never starts on its own under reduced motion. */
export const Autoplay: Story = { args: { autoplay: true } };

export const DotsOnly: Story = { args: { arrows: false } };
