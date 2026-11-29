export type BillingPlanId = "starter" | "professional" | "enterprise";
export interface BillingPlan {
    id: BillingPlanId;
    name: string;
    description: string;
    priceUsd: number;
    billingPeriod: "monthly" | "annual";
    spansIncluded: number;
    costPerExtraSpan: number;
    maxTeamMembers: number;
    features: {
        maxProjects: number;
        maxApiKeys: number;
        dataRetention: number;
        replayLab: boolean;
        customIntegrations: boolean;
        sso: boolean;
        support: "community" | "email" | "priority";
    };
    stripePriceId: string;
    stripeMeteringId?: string;
}
export declare const plans: Record<BillingPlanId, BillingPlan>;
export declare function getPlan(planId: BillingPlanId): BillingPlan;
export declare function calculateMonthlyCost(planId: BillingPlanId, spansUsed: number): number;
export declare function estimateMonthlyBill(planId: BillingPlanId, projectedSpans: number): {
    basePlanCost: number;
    overage: number;
    total: number;
    projectedSpans: number;
};
//# sourceMappingURL=plans.d.ts.map