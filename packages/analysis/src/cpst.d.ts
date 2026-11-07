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
export declare function calculateCpst(summaries: TraceSummary[], taskType: string | null): CpstResult;
export declare function estimateMonthlyCost(weeklyCosts: number[], availableDays: number): {
    estimated: number;
    isPartial: boolean;
};
export declare function calculateCpstDelta(monthlySavingsUsd: number, monthlySuccessfulTasks: number): number;
//# sourceMappingURL=cpst.d.ts.map