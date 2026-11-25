import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.tsx"],
    setupFiles: ["src/test-setup.ts"],
    // jsdom interaction tests can exceed the 5 s default on a busy CI runner.
    testTimeout: 15_000,
  },
});
