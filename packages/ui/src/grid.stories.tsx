import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "./card";
import { Grid, GridItem } from "./grid";

const meta = {
  title: "Layout/Grid",
  component: Grid,
  args: { gutter: "page" },
  argTypes: { gutter: { control: "inline-radio", options: ["page", "gutter", "none"] } },
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

const Cell = ({ children }: { children: string }) => (
  <Card tone="shade" padding="md" className="text-center text-small">
    {children}
  </Card>
);

/** Resize the window: phones stack, md splits in two, lg in three. */
export const Responsive: Story = {
  render: (args) => (
    <Grid {...args} className="max-w-page">
      {["Toán", "Ngữ văn", "Tiếng Anh", "Vật lý", "Hoá học", "Sinh học"].map((s) => (
        <GridItem key={s} span={{ base: 12, md: 6, lg: 4 }}>
          <Cell>{s}</Cell>
        </GridItem>
      ))}
    </Grid>
  ),
};

export const Columns: Story = {
  render: (args) => (
    <Grid {...args} className="max-w-page">
      {Array.from({ length: 12 }, (_, i) => (
        <GridItem key={i} span={{ base: 3, md: 2, lg: 1 }}>
          <Cell>{String(i + 1)}</Cell>
        </GridItem>
      ))}
      <GridItem span={{ base: 12, lg: 8 }}>
        <Cell>Nội dung · lg 8</Cell>
      </GridItem>
      <GridItem span={{ base: 12, lg: 4 }}>
        <Cell>Thanh bên · lg 4</Cell>
      </GridItem>
    </Grid>
  ),
};
