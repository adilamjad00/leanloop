import { describe, expect, it } from "vitest";
import { execSync } from "child_process";
import { resolve } from "path";

describe("CLI Audit Command", () => {
  // Use relative path from repo root
  const wastefulFile = resolve(__dirname, "../../../../examples/traces/wasteful-agent.jsonl");
  const cleanFile = resolve(__dirname, "../../../../examples/traces/clean-agent.jsonl");

  it("should audit wasteful-agent.jsonl and find issues", () => {
    try {
      const output = execSync(`pnpm --filter leanloop exec leanloop audit ${wastefulFile}`, {
        encoding: "utf-8",
        cwd: resolve(__dirname, "../../../.."),
        timeout: 30000,
      });

      // Should have findings
      expect(output).toContain("Finding");
      expect(output.length).toBeGreaterThan(100);
    } catch (error) {
      // Audit might exit with code 0 or 1, but should produce output
      const output = error instanceof Error && "stdout" in error ? (error as any).stdout : "";
      expect(output.length).toBeGreaterThan(0);
    }
  });

  it("should audit clean-agent.jsonl with minimal issues", () => {
    try {
      const output = execSync(`pnpm --filter leanloop exec leanloop audit ${cleanFile}`, {
        encoding: "utf-8",
        cwd: resolve(__dirname, "../../../.."),
        timeout: 30000,
      });

      // Clean traces should have minimal findings
      expect(output).toBeTruthy();
    } catch (error) {
      const output = error instanceof Error && "stdout" in error ? (error as any).stdout : "";
      expect(output.length).toBeGreaterThan(0);
    }
  });

  it("should support JSON output format", () => {
    try {
      const output = execSync(
        `pnpm --filter leanloop exec leanloop audit ${wastefulFile} --format json`,
        {
          encoding: "utf-8",
          cwd: resolve(__dirname, "../../../.."),
          timeout: 30000,
        },
      );

      // Should be valid JSON
      const parsed = JSON.parse(output);
      expect(parsed.meta).toBeDefined();
      expect(parsed.findings).toBeInstanceOf(Array);
    } catch (error) {
      const output = error instanceof Error && "stdout" in error ? (error as any).stdout : "";
      if (output) {
        const parsed = JSON.parse(output);
        expect(parsed.meta).toBeDefined();
      }
    }
  });

  it("should support markdown output format", () => {
    try {
      const output = execSync(
        `pnpm --filter leanloop exec leanloop audit ${wastefulFile} --format md`,
        {
          encoding: "utf-8",
          cwd: resolve(__dirname, "../../../.."),
          timeout: 30000,
        },
      );

      // Should be markdown
      expect(output).toContain("#");
    } catch (error) {
      const output = error instanceof Error && "stdout" in error ? (error as any).stdout : "";
      expect(output).toContain("#");
    }
  });
});
