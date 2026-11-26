import type { Meta, StoryObj } from "@storybook/react-vite";
import { monochromeSvg } from "@thichhoc-org/brand";
import { BookOpen, CircleCheck, Star } from "lucide-react";

import { Icon, type IconSize, type IconTone } from "./icon";

const sizes: IconSize[] = ["sm", "md", "lg"];
const tones: IconTone[] = ["inherit", "soft", "faint", "accent", "success", "warning", "danger"];

const meta = {
  title: "Foundations/Icon",
  component: Icon,
  args: { icon: BookOpen, size: "md", tone: "inherit" },
  argTypes: {
    icon: { control: false },
    size: { control: "inline-radio", options: sizes },
    tone: { control: "select", options: tones },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SizesAndTones: Story = {
  render: () => (
    <div className="flex flex-col gap-3 text-ink">
      {sizes.map((s) => (
        <div key={s} className="flex items-center gap-3">
          {tones.map((t) => (
            <Icon key={t} icon={BookOpen} size={s} tone={t} />
          ))}
          <Icon icon={<Star />} size={s} tone="warning" label="Yêu thích" />
          <Icon icon={CircleCheck} size={s} tone="success" />
        </div>
      ))}
    </div>
  ),
};

/** The daisy from @thichhoc-org/brand, in currentColor, at icon sizes. */
export const BrandMark: Story = {
  render: () => (
    <div className="flex items-center gap-3 text-accent">
      {sizes.map((s) => (
        <Icon key={s} svg={monochromeSvg(24, { fraction: 1 })} size={s} label="thichhoc.com" />
      ))}
    </div>
  ),
};
