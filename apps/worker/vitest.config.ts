import { defineConfig } from "vitest/config";

// Slower machines and synced folders make the first import of the AWS SDK take
// several seconds, so tests get a longer budget than the default.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["dist/**", "node_modules/**"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
