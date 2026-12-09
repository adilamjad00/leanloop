import { defineConfig } from "vitest/config";

// The audit test runs the built CLI in a child process, which is slow on the
// first run and on machines with synced folders.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["dist/**", "node_modules/**"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
