import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";

// Stories sit next to their component: src/<name>.stories.tsx.
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  viteFinal: (vite) =>
    mergeConfig(vite, {
      plugins: [tailwindcss()],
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
