import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { IconButton } from "./icon-button";
import { CopyIcon, SearchIcon } from "./icons";
import { Tooltip } from "./tooltip";

const meta = {
  title: "Overlays/Tooltip",
  component: Tooltip,
  args: {
    content: "Sao chép liên kết",
    children: <IconButton icon={<CopyIcon />} label="Sao chép liên kết" />,
  },
  decorators: [(Story) => <div className="flex min-h-48 items-center justify-center gap-4">{Story()}</div>],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The trigger already says the same thing (its `label`): the tooltip only shows it to sighted pointer users. */
export const OnIconButton: Story = {};

export const Sides: Story = {
  render: () => (
    <>
      {(["top", "bottom", "start", "end"] as const).map((side) => (
        <Tooltip key={side} side={side} content={`Phía ${side}`}>
          <Button variant="secondary">{side}</Button>
        </Tooltip>
      ))}
    </>
  ),
};

export const Open: Story = {
  args: { open: true, content: "Tìm kiếm", children: <IconButton icon={<SearchIcon />} label="Tìm kiếm" /> },
};
