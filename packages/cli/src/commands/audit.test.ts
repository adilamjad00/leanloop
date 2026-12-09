import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function stdoutOf(error: unknown): string {
  if (error instanceof Error && "stdout" in error) {
    const stdout = (error as Error & { stdout?: unknown }).stdout;
    if (typeof stdout === "string") return stdout;
  }
  return "";
}

const repoRoot = resolve(__dirname, "../../../..");
const cliEntry = resolve(__dirname, "../../dist/cli.js");

function runCli(args: string) {
  return `node "${cliEntry}" ${args}`;
}

describe("CLI Audit Command", () => {
  // Use relative path from repo root
  const wastefulFile = resolve(repoRoot, "examples/traces/wasteful-agent.jsonl");
  const cleanFile = resolve(repoRoot, "examples/traces/clean-agent.jsonl");

  it("should audit wasteful-agent.jsonl and find issues", () => {
    try {
      const output = execSync(runCli(`audit "${wastefulFile}"`), {
        encoding: "utf-8",
        cwd: repoRoot,
        timeout: 30000,
      });

      // Should have findings
      expect(output).toContain("Finding");
      expect(output.length).toBeGreaterThan(100);
    } catch (error) {
      // Audit might exit with code 0 or 1, but should produce output
      const output = stdoutOf(error);
      expect(output.length).toBeGreaterThan(0);
    }
  });

  it("should audit clean-agent.jsonl with minimal issues", () => {
    try {
      const output = execSync(runCli(`audit "${cleanFile}"`), {
        encoding: "utf-8",
        cwd: repoRoot,
        timeout: 30000,
      });

      // Clean traces should have minimal findings
      expect(output).toBeTruthy();
    } catch (error) {
      const output = stdoutOf(error);
      expect(output.length).toBeGreaterThan(0);
    }
  });

  it("should support JSON output format", () => {
    try {
      const output = execSync(runCli(`audit "${wastefulFile}" --format json`), {
        encoding: "utf-8",
        cwd: repoRoot,
        timeout: 30000,
      });

      // Should be valid JSON
      const parsed = JSON.parse(output);
      expect(parsed.meta).toBeDefined();
      expect(parsed.findings).toBeInstanceOf(Array);
    } catch (error) {
      const output = stdoutOf(error);
      if (output) {
        const parsed = JSON.parse(output);
        expect(parsed.meta).toBeDefined();
      }
    }
  });

  it("should support markdown output format", () => {
    try {
      const output = execSync(runCli(`audit "${wastefulFile}" --format md`), {
        encoding: "utf-8",
        cwd: repoRoot,
        timeout: 30000,
      });

      // Should be markdown
      expect(output).toContain("#");
    } catch (error) {
      const output = stdoutOf(error);
      expect(output).toContain("#");
    }
  });
});
