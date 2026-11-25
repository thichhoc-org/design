import type { Meta, StoryObj } from "@storybook/react-vite";

import { Anchor } from "./anchor";

const sections = [
  { id: "gioi-thieu", title: "Giới thiệu" },
  { id: "dinh-luat", title: "Định luật vạn vật hấp dẫn" },
  { id: "cong-thuc", title: "Công thức", nested: true },
  { id: "vi-du", title: "Ví dụ", nested: true },
  { id: "bai-tap", title: "Bài tập" },
];

const meta = {
  title: "Navigation/Anchor",
  component: Anchor,
  parameters: { layout: "fullscreen" },
  args: {
    offset: 16,
    items: [
      { href: "#gioi-thieu", label: "Giới thiệu" },
      {
        href: "#dinh-luat",
        label: "Định luật vạn vật hấp dẫn",
        children: [
          { href: "#cong-thuc", label: "Công thức" },
          { href: "#vi-du", label: "Ví dụ" },
        ],
      },
      { href: "#bai-tap", label: "Bài tập" },
    ],
  },
} satisfies Meta<typeof Anchor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A long lesson with its table of contents beside it; scroll the page to see the spy. */
export const LongLesson: Story = {
  render: (args) => (
    <div className="mx-auto flex max-w-page gap-10 px-gutter py-8 sm:px-gutter-wide">
      <article className="min-w-0 max-w-reader flex-1">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="pb-16">
            <h2 className={s.nested ? "text-h3 text-ink" : "font-display text-h2 text-ink"}>{s.title}</h2>
            {Array.from({ length: 6 }, (_, i) => (
              <p key={i} className="mt-4 text-reading text-ink-soft">
                Mọi vật có khối lượng đều hút nhau. Lực hút tỉ lệ thuận với tích hai khối lượng và tỉ lệ nghịch với bình
                phương khoảng cách giữa chúng.
              </p>
            ))}
          </section>
        ))}
      </article>
      <aside className="sticky top-4 hidden w-56 shrink-0 self-start md:block">
        <Anchor {...args} />
      </aside>
    </div>
  ),
};
