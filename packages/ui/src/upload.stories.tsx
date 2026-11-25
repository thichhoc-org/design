import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";

import { Upload, type UploadFile, type UploadVariant } from "./upload";

const meta = {
  title: "Inputs/Upload",
  component: Upload,
  args: { label: "Bài nộp" },
  decorators: [(Story) => <div className="max-w-app">{Story()}</div>],
} satisfies Meta<typeof Upload>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A fake server: every file climbs to 100 %, and any name containing "loi" fails. */
function FakeUpload({ variant, accept, maxCount, maxSize, label }: { variant: UploadVariant; accept?: string; maxCount?: number; maxSize?: number; label: string }) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => {
    timer.current = setInterval(() => {
      setFiles((list) =>
        list.map((f) => {
          if (f.status !== "uploading") return f;
          const progress = Math.min(100, (f.progress ?? 0) + 12);
          if (f.name.includes("loi") && progress > 50) return { ...f, status: "error", progress: undefined };
          return progress >= 100 ? { ...f, status: "done", progress: 100 } : { ...f, progress };
        }),
      );
    }, 300);
    return () => clearInterval(timer.current);
  }, []);
  return (
    <Upload
      label={label}
      variant={variant}
      accept={accept}
      maxCount={maxCount}
      maxSize={maxSize}
      camera
      value={files}
      hint="Tên tệp có “loi” sẽ thất bại để thử nút Thử lại"
      onSelect={(picked) =>
        setFiles((list) => [
          ...(maxCount === 1 ? [] : list),
          ...picked.map<UploadFile>((file) => ({
            id: `${file.name}-${file.lastModified}-${Math.random()}`,
            name: file.name,
            size: file.size,
            status: "uploading",
            progress: 0,
            thumbnail: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
          })),
        ])
      }
      onRetry={(f) => setFiles((list) => list.map((x) => (x.id === f.id ? { ...x, status: "uploading", progress: 0, name: x.name.replace("loi", "") } : x)))}
      onValueChange={setFiles}
    />
  );
}

export const Button: Story = { render: () => <FakeUpload label="Bài nộp" variant="button" maxSize={10 * 1024 * 1024} /> };

export const Dropzone: Story = {
  render: () => <FakeUpload label="Tài liệu" variant="dropzone" accept=".pdf,.docx,image/*" maxCount={5} maxSize={20 * 1024 * 1024} />,
};

export const PictureCard: Story = { render: () => <FakeUpload label="Ảnh lớp học" variant="picture-card" accept="image/*" maxCount={6} /> };

export const Statuses: Story = {
  args: {
    label: "Tệp đính kèm",
    value: [
      { id: "1", name: "bai-tap-tuan-12.pdf", size: 1_258_291, status: "done", url: "#" },
      { id: "2", name: "anh-thi-nghiem.png", size: 3_400_000, status: "uploading", progress: 45 },
      { id: "3", name: "de-cuong.docx", size: 80_000, status: "error", error: "Mất kết nối, thử lại sau" },
    ],
    onRetry: () => {},
  },
};

export const Uncontrolled: Story = {
  args: { label: "Ảnh đại diện", variant: "picture-card", accept: "image/*", maxCount: 1, error: undefined },
};

export const Disabled: Story = { args: { label: "Bài nộp", variant: "dropzone", disabled: true, hint: "Đã hết hạn nộp" } };
