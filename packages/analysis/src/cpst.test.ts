import { describe, expect, it } from "vitest";

import { calculateCpst, calculateCpstDelta, estimateMonthlyCost } from "./cpst";
import type { TraceSummary } from "./cpst";

describe("CPST Calculation", () => {
  it("calculates CPST for task type", () => {
    const summaries: TraceSummary[] = [
      {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: "research",
        totalCostUsd: 0.5,
        outcome: "success",
        outcomeSource: "sdk",
      },
      {
        traceId: "tr_2",
        projectId: "proj_1",
        taskType: "research",
        totalCostUsd: 0.6,
        outcome: "success",
        outcomeSource: "sdk",
      },
      {
        traceId: "tr_3",
        projectId: "proj_1",
        taskType: "research",
        totalCostUsd: 0.4,
        outcome: "failure",
        outcomeSource: "sdk",
      },
    ];

    const result = calculateCpst(summaries, "research");

    expect(result.taskCount).toBe(3);
    expect(result.successCount).toBe(2);
    expect(result.totalCostUsd).toBeCloseTo(1.1, 5);
    expect(result.cpstUsd).toBeCloseTo(0.55, 5);
  });

  it("returns zero CPST when no successful tasks", () => {
    const summaries: TraceSummary[] = [
      {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: "research",
        totalCostUsd: 0.5,
        outcome: "failure",
        outcomeSource: "sdk",
      },
    ];

    const result = calculateCpst(summaries, "research");

    expect(result.cpstUsd).toBe(0);
    expect(result.successCount).toBe(0);
  });

  it("calculates CPST across all task types", () => {
    const summaries: TraceSummary[] = [
      {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: "research",
        totalCostUsd: 0.5,
        outcome: "success",
        outcomeSource: "sdk",
      },
      {
        traceId: "tr_2",
        projectId: "proj_1",
        taskType: "writing",
        totalCostUsd: 0.3,
        outcome: "success",
        outcomeSource: "sdk",
      },
    ];

    const result = calculateCpst(summaries, null);

    expect(result.taskCount).toBe(2);
    expect(result.successCount).toBe(2);
    expect(result.cpstUsd).toBeCloseTo(0.4, 5);
  });

  it("estimates monthly cost from weekly data", () => {
    const weeklyCosts = [100, 120, 90];
    const result = estimateMonthlyCost(weeklyCosts, 21);

    const averageWeekly = (100 + 120 + 90) / 3;
    const expected = (averageWeekly / 7) * 30;

    expect(result.estimated).toBeCloseTo(expected, 2);
    expect(result.isPartial).toBe(false);
  });

  it("marks estimate as partial for less than 7 days", () => {
    const weeklyCosts = [50];
    const result = estimateMonthlyCost(weeklyCosts, 3);

    expect(result.isPartial).toBe(true);
  });

  it("calculates CPST delta", () => {
    const delta = calculateCpstDelta(1000, 50);
    expect(delta).toBeCloseTo(20, 5);
  });

  it("returns zero CPST delta when no monthly tasks", () => {
    const delta = calculateCpstDelta(1000, 0);
    expect(delta).toBe(0);
  });
});
