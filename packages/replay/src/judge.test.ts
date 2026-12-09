import { describe, expect, it } from "vitest";
import { parseJudgeVerdict, presentPair, toOutcome } from "./judge";

const input = {
  taskPrompt: "Answer the customer.",
  originalOutput: "Refund approved.",
  candidateOutput: "Refund declined.",
  seed: "trace-1:experiment-1",
};

describe("pairwise judge", () => {
  it("always maps displayed A and B to the right source", () => {
    for (let index = 0; index < 20; index += 1) {
      const pair = presentPair({ ...input, seed: `seed-${index}` });
      expect(pair.a).toBe(pair.candidateIsA ? input.candidateOutput : input.originalOutput);
      expect(pair.b).toBe(pair.candidateIsA ? input.originalOutput : input.candidateOutput);
      expect(pair.prompt).toContain("<answer_a>");
      expect(pair.prompt).toContain("A, B, or tie");
    }
  });

  it("randomizes position across seeds", () => {
    const positions = new Set(
      Array.from(
        { length: 30 },
        (_, index) => presentPair({ ...input, seed: `seed-${index}` }).candidateIsA,
      ),
    );
    expect(positions.size).toBe(2);
  });

  it("parses only the enum", () => {
    expect(parseJudgeVerdict("A")).toBe("A");
    expect(parseJudgeVerdict("b.")).toBe("B");
    expect(parseJudgeVerdict(" Tie ")).toBe("tie");
    expect(parseJudgeVerdict("A is better")).toBe("A");
    expect(parseJudgeVerdict("candidate")).toBe("invalid");
    expect(parseJudgeVerdict("")).toBe("invalid");
  });

  it("converts verdicts to win, loss, tie and invalid", () => {
    expect(toOutcome("A", true)).toBe("win");
    expect(toOutcome("A", false)).toBe("loss");
    expect(toOutcome("B", true)).toBe("loss");
    expect(toOutcome("B", false)).toBe("win");
    expect(toOutcome("tie", true)).toBe("tie");
    expect(toOutcome("invalid", true)).toBe("invalid");
  });
});
