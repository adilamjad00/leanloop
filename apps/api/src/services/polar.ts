import type { BillingPlanId } from "@leanloop/core";
import { getPlan } from "@leanloop/core";
import {
  createRepos,
  findWorkspaceIdByPolarCustomerId,
  findWorkspaceIdByPolarSubscriptionId,
} from "@leanloop/db";
import { type Environment, createPolar, webhooks } from "@polar-sh/sdk/2026-10";
import pino from "pino";

const logger = pino();

let polarClient: ReturnType<typeof createPolar> | null = null;

function getPolar() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("POLAR_ACCESS_TOKEN not configured");
  }
  polarClient ??= createPolar({
    accessToken,
    environment: (process.env.POLAR_ENVIRONMENT as Environment | undefined) || "production",
  });
  return polarClient;
}

export function isPolarConfigured(): boolean {
  return Boolean(process.env.POLAR_ACCESS_TOKEN);
}

const PRODUCT_ENV: Record<BillingPlanId, string> = {
  early: "POLAR_PRODUCT_EARLY",
  starter: "POLAR_PRODUCT_STARTER",
  professional: "POLAR_PRODUCT_PROFESSIONAL",
  enterprise: "POLAR_PRODUCT_ENTERPRISE",
};

/**
 * Polar product ids are created in the Polar dashboard and differ between the
 * sandbox and production environment, so they are configured per environment.
 * The placeholder ids in @leanloop/core are only a development fallback.
 */
export function resolvePolarProductId(planId: BillingPlanId): string {
  const configured = process.env[PRODUCT_ENV[planId]];
  if (configured) return configured;
  const plan = getPlan(planId);
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${PRODUCT_ENV[planId]} is not configured`);
  }
  return plan.polarProductId;
}

export function mapProductIdToPlanId(productId: string | null | undefined): BillingPlanId | null {
  if (!productId) return null;
  for (const planId of ["early", "starter", "professional", "enterprise"] as const) {
    if (getPlan(planId).polarProductId === productId) return planId;
    if (process.env[PRODUCT_ENV[planId]] === productId) return planId;
  }
  return null;
}

/**
 * Starts a Polar checkout. The workspace id is sent as the external customer id
 * so later events link back to the workspace without a stored mapping.
 */
export async function createCheckoutSession(input: {
  workspaceId: string;
  email: string;
  planId: BillingPlanId;
  successUrl: string;
  returnUrl: string;
}): Promise<{ id: string; url: string }> {
  const checkout = await getPolar().checkouts.create({
    products: [resolvePolarProductId(input.planId)],
    external_customer_id: input.workspaceId,
    customer_email: input.email,
    success_url: `${input.successUrl}&checkout_id={CHECKOUT_ID}`,
    return_url: input.returnUrl,
    metadata: { workspaceId: input.workspaceId, planId: input.planId },
    allow_discount_codes: true,
  });

  logger.info(
    { workspaceId: input.workspaceId, planId: input.planId, checkoutId: checkout.id },
    "Created Polar checkout session",
  );
  return checkout;
}

/** Opens the Polar customer portal for a workspace that has a customer. */
export async function createPortalSession(
  workspaceId: string,
  returnUrl: string,
): Promise<string | null> {
  const repos = createRepos({ workspaceId });
  const workspace = await repos.getWorkspace();
  const customerId = workspace?.polarCustomerId;
  if (!customerId) return null;

  const session = await getPolar().customerSessions.create({
    customer_id: customerId,
    return_url: returnUrl,
  });
  return session.customer_portal_url;
}

export async function cancelSubscription(
  workspaceId: string,
  immediate = false,
): Promise<{ status: string } | null> {
  const repos = createRepos({ workspaceId });
  const subscription = await repos.getBillingSubscription();
  if (!subscription) return null;

  const updated = immediate
    ? await getPolar().subscriptions.revoke(subscription.polarSubscriptionId)
    : await getPolar().subscriptions.update(subscription.polarSubscriptionId, {
        cancel_at_period_end: true,
      });

  logger.info(
    { workspaceId, subscriptionId: subscription.polarSubscriptionId, immediate },
    "Requested subscription cancellation",
  );
  return updated;
}

type PolarSubscriptionLike = {
  id: string;
  customer_id: string;
  status: string;
  product_id: string;
  cancel_at_period_end?: boolean;
  current_period_start?: string | null;
  current_period_end?: string | null;
  trial_end?: string | null;
  metadata?: Record<string, string | number | boolean> | null;
  customer?: { id: string; email?: string | null } | null;
};

type PolarOrderLike = {
  id: string;
  customer_id: string;
  status: string;
  paid?: boolean;
  total_amount?: number | null;
  invoice_number?: string | null;
  billing_reason?: string | null;
  created_at?: string | null;
  metadata?: Record<string, string | number | boolean> | null;
};

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function metadataWorkspaceId(
  metadata: Record<string, string | number | boolean> | null | undefined,
): string | null {
  const value = metadata?.workspaceId;
  return typeof value === "string" ? value : null;
}

async function resolveWorkspaceId(input: {
  customerId?: string | null;
  subscriptionId?: string | null;
  metadata?: Record<string, string | number | boolean> | null;
}): Promise<string | null> {
  return (
    metadataWorkspaceId(input.metadata) ??
    (input.customerId ? await findWorkspaceIdByPolarCustomerId(input.customerId) : null) ??
    (input.subscriptionId ? await findWorkspaceIdByPolarSubscriptionId(input.subscriptionId) : null)
  );
}

async function syncSubscription(
  subscription: PolarSubscriptionLike,
  workspaceIdHint?: string | null,
) {
  const customerId = subscription.customer?.id ?? subscription.customer_id;
  const workspaceId =
    workspaceIdHint ??
    (await resolveWorkspaceId({
      customerId,
      subscriptionId: subscription.id,
      metadata: subscription.metadata,
    }));

  if (!workspaceId || !customerId) {
    logger.warn(
      { subscriptionId: subscription.id },
      "Polar subscription is not linked to a workspace",
    );
    return;
  }

  const repos = createRepos({ workspaceId });
  const existing = await repos.getBillingSubscription();
  const metadataPlanId = subscription.metadata?.planId;
  const planId =
    mapProductIdToPlanId(subscription.product_id) ??
    (typeof metadataPlanId === "string" &&
    ["early", "starter", "professional", "enterprise"].includes(metadataPlanId)
      ? (metadataPlanId as BillingPlanId)
      : null) ??
    (existing?.planId as BillingPlanId | undefined) ??
    "starter";
  const plan = getPlan(planId);
  const status = subscription.status;
  const ended = status === "canceled" || status === "incomplete_expired";

  // The subscription row references billing_plan(id), so the plan must exist
  // before the first subscription is written.
  await repos.upsertBillingPlan({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    priceUsd: plan.priceUsd.toFixed(2),
    billingPeriod: plan.billingPeriod,
    spansIncluded: plan.spansIncluded,
    costPerExtraSpan: plan.costPerExtraSpan.toFixed(6),
    maxTeamMembers: plan.maxTeamMembers,
    features: plan.features,
    polarProductId: resolvePolarProductId(planId),
    polarMeterId: plan.polarMeterId ?? null,
  });

  await repos.upsertBillingSubscription({
    polarCustomerId: customerId,
    polarSubscriptionId: subscription.id,
    planId,
    status,
    currentPeriodStart: toDate(subscription.current_period_start),
    currentPeriodEnd: toDate(subscription.current_period_end),
    cancelAtPeriodEnd: subscription.cancel_at_period_end ? "true" : "false",
    trialEndsAt: toDate(subscription.trial_end),
  });

  if (ended) {
    await repos.updateWorkspaceBilling({ plan: "free", spanQuotaMonthly: 100_000 });
    logger.info(
      { workspaceId, subscriptionId: subscription.id },
      "Polar subscription ended; workspace downgraded",
    );
    return;
  }

  await repos.updateWorkspaceBilling({
    plan: plan.id,
    spanQuotaMonthly: plan.spansIncluded,
    polarCustomerId: customerId,
  });

  logger.info(
    { workspaceId, subscriptionId: subscription.id, planId, status },
    "Synchronized Polar subscription",
  );
}

async function recordOrder(eventType: string, order: PolarOrderLike) {
  const workspaceId = await resolveWorkspaceId({
    customerId: order.customer_id,
    metadata: order.metadata,
  });
  if (!workspaceId) {
    logger.warn({ orderId: order.id }, "Polar order is not linked to a workspace");
    return;
  }

  const paid = Boolean(order.paid) || order.status === "paid";
  const cents = order.total_amount ?? 0;
  const repos = createRepos({ workspaceId });

  await repos.upsertBillingInvoice({
    polarOrderId: order.id,
    amountUsd: (cents / 100).toFixed(2),
    status: order.status,
    paidAt: paid ? (toDate(order.created_at) ?? new Date()) : null,
    dueDateAt: null,
    pdfUrl: null,
    metadata: {
      eventType,
      invoiceNumber: order.invoice_number ?? null,
      billingReason: order.billing_reason ?? null,
    },
  });

  logger.info({ workspaceId, orderId: order.id, paid }, "Recorded Polar order");
}

export async function handleWebhook(event: webhooks.WebhookPayload) {
  switch (event.type) {
    case "checkout.updated": {
      const checkout = event.data;
      const workspaceId =
        typeof checkout.metadata?.workspaceId === "string" ? checkout.metadata.workspaceId : null;
      const customerId = checkout.customer_id;
      if (workspaceId && customerId) {
        await createRepos({ workspaceId }).updateWorkspaceBilling({
          polarCustomerId: customerId,
        });
      }
      break;
    }

    case "subscription.created":
    case "subscription.active":
    case "subscription.updated":
    case "subscription.uncanceled":
    case "subscription.canceled":
    case "subscription.revoked":
    case "subscription.past_due":
    case "subscription.paused":
    case "subscription.resumed":
    case "subscription.cycled":
      await syncSubscription(event.data as unknown as PolarSubscriptionLike);
      break;

    case "order.created":
    case "order.paid":
    case "order.updated":
    case "order.refunded":
      await recordOrder(event.type, event.data as unknown as PolarOrderLike);
      break;

    default:
      logger.debug({ eventType: event.type }, "Unhandled Polar webhook event");
  }
}

export async function verifyPolarWebhook(
  body: string,
  headers: { id: string; timestamp: string; signature: string },
): Promise<webhooks.WebhookPayload> {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error("POLAR_WEBHOOK_SECRET not configured");
  }

  return webhooks.validateEvent(
    body,
    {
      "webhook-id": headers.id,
      "webhook-timestamp": headers.timestamp,
      "webhook-signature": headers.signature,
    },
    webhookSecret,
  );
}
