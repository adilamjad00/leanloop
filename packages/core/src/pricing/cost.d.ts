import type { SpanNode } from "../types/trace";
export interface CostResult {
    costUsd: number | null;
    source: string;
}
export declare function computeCost(span: SpanNode, at?: Date): CostResult;
export declare function batchComputeCosts(spans: SpanNode[], at?: Date): CostResult[];
export declare function sumCosts(spans: SpanNode[], at?: Date): number;
//# sourceMappingURL=cost.d.ts.map