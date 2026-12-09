import { describe, expect, it } from "vitest";
import { compareReplayOutputs } from "./replay-comparison";

const finished = (text: string) => ({ text, finished: true });

describe("compareReplayOutputs", () => {
  it("accepts reordered JSON object keys", () => {
    expect(
      compareReplayOutputs(
        finished('{"ready":true,"items":[1,2]}'),
        finished('{"items":[1,2],"ready":true}'),
        "json",
      ).outcome,
    ).toBe("match");
  });

  it("preserves array order and type differences", () => {
    expect(compareReplayOutputs(finished("[1,2]"), finished("[2,1]"), "json").outcome).toBe(
      "different",
    );
    expect(
      compareReplayOutputs(finished('{"quantity":1}'), finished('{"quantity":"1"}'), "json")
        .outcome,
    ).toBe("different");
  });

  it("treats malformed JSON as inconclusive", () => {
    expect(compareReplayOutputs(finished("ready"), finished('"ready"'), "json").outcome).toBe(
      "inconclusive",
    );
  });

  it("does not accept integer values beyond safe precision", () => {
    expect(
      compareReplayOutputs(finished("9007199254740992"), finished("9007199254740993"), "json")
        .outcome,
    ).toBe("inconclusive");
  });

  it("fails a truncated candidate and does not judge an incomplete baseline", () => {
    const truncated = { text: "partial", finished: false };
    expect(compareReplayOutputs(finished("complete"), truncated, "text").outcome).toBe("different");
    expect(compareReplayOutputs(truncated, finished("complete"), "text").outcome).toBe(
      "inconclusive",
    );
  });
});
