import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// Load the repo-root .env so integration suites run when a database is up.
try {
  process.loadEnvFile(resolve(__dirname, "../../.env"));
} catch {
  // No .env: integration suites skip themselves through skipIf.
}

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      lines: 80,
      functions: 80,
      branches: 80,
      statements: 80,
    },
  },
});
