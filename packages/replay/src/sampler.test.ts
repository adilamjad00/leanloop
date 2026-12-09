import { describe, expect, it } from "vitest";
import { type SampleItem, stratifiedSample } from "./sampler";

function makeItems(): SampleItem[] {
  const items: SampleItem[] = [];
  for (let index = 0; index < 90; index += 1) {
    items.push({
      traceId: `refund-${index}`,
      taskType: "refund",
      outcome: index % 3 === 0 ? "failure" : "success",
      costUsd: index,
    });
  }
  for (let index = 0; index < 10; index += 1) {
    items.push({
      traceId: `triage-${index}`,
      taskType: "triage",
      outcome: "success",
      costUsd: index,
    });
  }
  return items;
}

describe("stratifiedSample", () => {
  it("returns the requested size", () => {
    expect(stratifiedSample(makeItems(), 20, 7)).toHaveLength(20);
  });

  it("is deterministic for the same seed", () => {
    const first = stratifiedSample(makeItems(), 25, 42).map((item) => item.traceId);
    const second = stratifiedSample(makeItems(), 25, 42).map((item) => item.traceId);
    expect(first).toEqual(second);
  });

  it("keeps every stratum represented when the sample is large enough", () => {
    const sample = stratifiedSample(makeItems(), 20, 1);
    const keys = new Set(sample.map((item) => `${item.taskType}|${item.outcome}`));
    expect(keys).toContain("triage|success");
    expect(keys).toContain("refund|success");
    expect(keys).toContain("refund|failure");
  });

  it("returns all items when the sample covers the population", () => {
    const items = makeItems();
    expect(stratifiedSample(items, 500, 3)).toHaveLength(items.length);
  });

  it("handles empty input and zero size", () => {
    expect(stratifiedSample([], 10, 0)).toEqual([]);
    expect(stratifiedSample(makeItems(), 0, 0)).toEqual([]);
  });
});
