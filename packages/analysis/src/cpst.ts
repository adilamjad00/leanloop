export interface TraceSummary {
  traceId: string;
  projectId: string;
  taskType: string | null;
  totalCostUsd: number;
  outcome: "success" | "failure" | "unknown";
  outcomeSource: "sdk" | "event" | "rule" | "inferred" | null;
}

export interface CpstResult {
  totalCostUsd: number;
  taskCount: number;
  successCount: number;
  cpstUsd: number;
}

export function calculateCpst(summaries: TraceSummary[], taskType: string | null): CpstResult {
  // Filter to specific task type if provided
  const filtered = taskType ? summaries.filter((s) => s.taskType === taskType) : summaries;

  if (filtered.length === 0) {
    return {
      totalCostUsd: 0,
      taskCount: 0,
      successCount: 0,
      cpstUsd: 0,
    };
  }

  // Count successful tasks and their costs
  const successfulTasks = filtered.filter((s) => s.outcome === "success");
  const successCount = successfulTasks.length;

  if (successCount === 0) {
    return {
      totalCostUsd: 0,
      taskCount: filtered.length,
      successCount: 0,
      cpstUsd: 0,
    };
  }

  // CPST is only based on successful task costs
  const totalCostUsd = successfulTasks.reduce((sum, s) => sum + s.totalCostUsd, 0);
  const cpstUsd = totalCostUsd / successCount;

  return {
    totalCostUsd,
    taskCount: filtered.length,
    successCount,
    cpstUsd,
  };
}

export function estimateMonthlyCost(
  weeklyCosts: number[],
  availableDays: number,
): {
  estimated: number;
  isPartial: boolean;
} {
  if (weeklyCosts.length === 0) {
    return { estimated: 0, isPartial: true };
  }

  // Average the available weeks
  const averageWeeklyCost = weeklyCosts.reduce((a, b) => a + b, 0) / weeklyCosts.length;

  // Scale to 30 days
  const estimated = (averageWeeklyCost / 7) * 30;

  // If we have less than 7 days, mark as partial
  const isPartial = availableDays < 7;

  return { estimated, isPartial };
}

export function calculateCpstDelta(
  monthlySavingsUsd: number,
  monthlySuccessfulTasks: number,
): number {
  if (monthlySuccessfulTasks === 0) {
    return 0;
  }

  return monthlySavingsUsd / monthlySuccessfulTasks;
}
