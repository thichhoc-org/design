import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";

// The exam package keeps its own Storybook (same setup as @thichhoc-org/ui's): stories sit next to their component,
// src/<name>.stories.tsx, and draw the reference exams in packages/exam/examples/.
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  viteFinal: (vite) =>
    mergeConfig(vite, {
      plugins: [tailwindcss()],
      // @thichhoc-org/ui from its sources, so its stories and these never need a build first.
      resolve: {
        alias: { "@thichhoc-org/ui": decodeURIComponent(new URL("../../ui/src/index.ts", import.meta.url).pathname) },
      },
      build: {
        chunkSizeWarningLimit: 4096,
        rolldownOptions: {
          // Base UI and our components carry Next's "use client"; the browser bundle ignores it.
          onwarn(warning: { code?: string }, warn: (w: unknown) => void) {
            if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
          },
        },
      },
    }),
};

export default config;
