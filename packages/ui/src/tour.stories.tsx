import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import { Button } from "./button";
import { Card } from "./card";
import { Tour } from "./tour";

function Demo({ spotlight = true }: { spotlight?: boolean }) {
  const [open, setOpen] = useState(false);
  const create = useRef<HTMLButtonElement>(null);
  const grades = useRef<HTMLDivElement>(null);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        <Button ref={create}>Tạo lớp</Button>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Xem hướng dẫn
        </Button>
      </div>
      <div ref={grades}>
        <Card>Sổ điểm của lớp 7A</Card>
      </div>
      <Tour
        open={open}
        onOpenChange={setOpen}
        spotlight={spotlight}
        steps={[
          { target: create, title: "Tạo lớp đầu tiên", body: "Bấm đây để tạo lớp và mời học sinh bằng mã QR." },
          { target: grades, title: "Sổ điểm", body: "Điểm của từng bài kiểm tra hiện ở đây.", side: "top" },
          { title: "Xong rồi!", body: "Bạn có thể xem lại hướng dẫn trong phần Trợ giúp." },
        ]}
      />
    </div>
  );
}

const meta = {
  title: "Overlays/Tour",
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ← / → step, Esc skips. Under reduced motion the spotlight jumps instead of sliding. */
export const Spotlight: Story = {};

export const WithoutSpotlight: Story = { args: { spotlight: false } };
