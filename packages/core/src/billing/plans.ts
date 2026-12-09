// Billing plans configuration.
// Product ids for each plan are created in Polar and configured per environment.

export type BillingPlanId = "early" | "starter" | "professional" | "enterprise";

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
    dataRetention: number; // days
    replayLab: boolean;
    customIntegrations: boolean;
    sso: boolean;
    support: "community" | "email" | "priority";
  };
  polarProductId: string;
  polarMeterId?: string;
}

/** Number of early-adopter seats sold at the discounted price. */
export const EARLY_ADOPTER_SEAT_LIMIT = 30;

export const plans: Record<BillingPlanId, BillingPlan> = {
  early: {
    id: "early",
    name: "Early Adopter",
    description: "The first 30 customers pay $15 per month, locked in",
    priceUsd: 15,
    billingPeriod: "monthly",
    spansIncluded: 100_000,
    costPerExtraSpan: 0.0001,
    maxTeamMembers: 2,
    features: {
      maxProjects: 3,
      maxApiKeys: 5,
      dataRetention: 30,
      replayLab: false,
      customIntegrations: false,
      sso: false,
      support: "community",
    },
    polarProductId: "product_early_monthly",
  },

  starter: {
    id: "starter",
    name: "Starter",
    description: "For individuals and small teams",
    priceUsd: 29,
    billingPeriod: "monthly",
    spansIncluded: 100_000,
    costPerExtraSpan: 0.0001, // $0.0001 per span over limit
    maxTeamMembers: 2,
    features: {
      maxProjects: 3,
      maxApiKeys: 5,
      dataRetention: 30,
      replayLab: false,
      customIntegrations: false,
      sso: false,
      support: "community",
    },
    polarProductId: "product_starter_monthly",
  },

  professional: {
    id: "professional",
    name: "Professional",
    description: "For growing teams and larger agents",
    priceUsd: 99,
    billingPeriod: "monthly",
    spansIncluded: 1_000_000,
    costPerExtraSpan: 0.00005, // $0.00005 per span over limit
    maxTeamMembers: 10,
    features: {
      maxProjects: 50,
      maxApiKeys: 50,
      dataRetention: 90,
      replayLab: true,
      customIntegrations: true,
      sso: false,
      support: "email",
    },
    polarProductId: "product_professional_monthly",
    polarMeterId: "meter_professional",
  },

  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    description: "For large-scale deployments",
    priceUsd: 0, // Custom pricing
    billingPeriod: "annual",
    spansIncluded: 10_000_000,
    costPerExtraSpan: 0.00001, // $0.00001 per span
    maxTeamMembers: 999,
    features: {
      maxProjects: 999,
      maxApiKeys: 999,
      dataRetention: 180,
      replayLab: true,
      customIntegrations: true,
      sso: true,
      support: "priority",
    },
    polarProductId: "product_enterprise",
    polarMeterId: "meter_enterprise",
  },
};

export function getPlan(planId: BillingPlanId): BillingPlan {
  const plan = plans[planId];
  if (!plan) {
    throw new Error(`Unknown billing plan: ${planId}`);
  }
  return plan;
}

export function calculateMonthlyCost(planId: BillingPlanId, spansUsed: number): number {
  const plan = getPlan(planId);

  if (spansUsed <= plan.spansIncluded) {
    return plan.priceUsd;
  }

  const extraSpans = spansUsed - plan.spansIncluded;
  const extraCost = extraSpans * plan.costPerExtraSpan;

  return plan.priceUsd + extraCost;
}

export function estimateMonthlyBill(
  planId: BillingPlanId,
  projectedSpans: number,
): {
  basePlanCost: number;
  overage: number;
  total: number;
  projectedSpans: number;
} {
  const plan = getPlan(planId);
  const baseCost = plan.priceUsd;

  if (projectedSpans <= plan.spansIncluded) {
    return {
      basePlanCost: baseCost,
      overage: 0,
      total: baseCost,
      projectedSpans,
    };
  }

  const extraSpans = projectedSpans - plan.spansIncluded;
  const overageCost = extraSpans * plan.costPerExtraSpan;

  return {
    basePlanCost: baseCost,
    overage: overageCost,
    total: baseCost + overageCost,
    projectedSpans,
  };
}
