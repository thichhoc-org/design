import { defineConfig } from "vitest/config";

export default defineConfig({
  // Tests run before `pnpm build` in CI, so @thichhoc-org/ui comes from its sources.
  resolve: { alias: { "@thichhoc-org/ui": decodeURIComponent(new URL("../ui/src/index.ts", import.meta.url).pathname) } },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    setupFiles: ["src/test-setup.ts"],
    // jsdom interaction tests can exceed the 5 s default on a busy CI runner.
    testTimeout: 15_000,
  },
});
