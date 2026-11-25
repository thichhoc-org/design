import type { Decorator, Preview } from "@storybook/react-vite";

import { AppProvider } from "@thichhoc-org/ui";
import type { Density, Locale } from "@thichhoc-org/ui";
import "@thichhoc-org/markdown/markdown.css";
import "./storybook.css";

/**
 * Scheme, density and locale from the toolbar, through AppProvider exactly as an app mounts it: it writes
 * `data-theme` / `data-density` / `lang` on <html> and hosts toasts and useDialog().
 */
const withTheme: Decorator = (Story, { globals }) => (
  <AppProvider
    scheme={globals.theme === "dark" ? "dark" : "light"}
    density={(globals.density as Density | undefined) ?? "comfortable"}
    locale={(globals.locale as Locale | undefined) ?? "vi"}
  >
    <Story />
  </AppProvider>
);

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
    density: {
      description: "Comfortable / compact density",
      toolbar: {
        title: "Density",
        icon: "component",
        items: [
          { value: "comfortable", title: "Comfortable" },
          { value: "compact", title: "Compact" },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: "Language of the built-in strings",
      toolbar: {
        title: "Locale",
        icon: "globe",
        items: [
          { value: "vi", title: "Tiếng Việt" },
          { value: "en", title: "English" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light", density: "comfortable", locale: "vi" },
  decorators: [withTheme],
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    backgrounds: { disable: true },
  },
};

export default preview;
