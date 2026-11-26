import type { Meta, StoryObj } from "@storybook/react-vite";

import { Splitter } from "./splitter";

const meta = {
  title: "Layout/Splitter",
  component: Splitter,
  args: { start: null, end: null, orientation: "horizontal", defaultSize: 50, min: 20, max: 80, step: 5 },
  argTypes: { orientation: { control: "inline-radio", options: ["horizontal", "vertical"] } },
} satisfies Meta<typeof Splitter>;

export default meta;
type Story = StoryObj<typeof meta>;

const Editor = () => (
  <div className="h-full bg-paper-card p-4 font-mono text-small text-ink">
    # Bài 1. Phân số{"\n\n"}Một phân số có dạng a/b với b khác 0.
  </div>
);

const Preview = () => (
  <div className="h-full p-4">
    <h3 className="font-display text-h3 text-ink">Bài 1. Phân số</h3>
    <p className="mt-2 text-body text-ink-soft">Một phân số có dạng a/b với b khác 0.</p>
  </div>
);

/** Drag the bar, or Tab to it and use ←/→, Home, End. */
export const EditorAndPreview: Story = {
  render: (args) => (
    <Splitter
      {...args}
      start={<Editor />}
      end={<Preview />}
      className="h-80 max-w-page overflow-hidden rounded-lg border border-rule"
    />
  ),
};

export const Vertical: Story = {
  ...EditorAndPreview,
  args: { start: null, end: null, orientation: "vertical", defaultSize: 40 },
};
