import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Pagination, type PaginationProps } from "./pagination";

function Controlled(props: Partial<PaginationProps>) {
  const [page, setPage] = useState(props.page ?? 5);
  const [pageSize, setPageSize] = useState(props.pageSize ?? 20);
  const [loading, setLoading] = useState(false);
  return (
    <Pagination
      total={230}
      {...props}
      page={page}
      pageSize={pageSize}
      loading={loading}
      onPageChange={(p) => {
        if (props.variant !== "loadMore") return setPage(p);
        setLoading(true);
        setTimeout(() => {
          setPage(p);
          setLoading(false);
        }, 600);
      }}
      onPageSizeChange={(s) => {
        setPageSize(s);
        setPage(1);
      }}
    />
  );
}

const meta = {
  title: "Navigation/Pagination",
  component: Pagination,
  args: { page: 5, pageSize: 20, total: 230 },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pages: Story = {};

export const Everything: Story = { args: { showTotal: true, showJumper: true } };

export const Small: Story = { args: { size: "sm", showTotal: true } };

export const Simple: Story = { args: { variant: "simple" } };

export const LoadMore: Story = { args: { variant: "loadMore", page: 2 } };
