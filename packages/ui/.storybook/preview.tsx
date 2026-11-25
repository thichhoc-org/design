import type { Decorator, Preview } from "@storybook/react-vite";
import { useLayoutEffect } from "react";

import { ToastProvider } from "../src/toast";
import "./storybook.css";

/** Light / dark: sets `data-theme` on <html>, exactly as an app does (tokens.css). */
const withTheme: Decorator = (Story, { globals }) => {
  const theme = globals.theme === "dark" ? "dark" : "light";
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = "vi";
  }, [theme]);
  return (
    <ToastProvider>
      <Story />
    </ToastProvider>
  );
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Light / dark scheme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light", icon: "sun" },
          { value: "dark", title: "Dark", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light" },
  decorators: [withTheme],
  parameters: {
    layout: "padded",
    controls: { expanded: true },
    backgrounds: { disable: true },
  },
};

export default preview;
