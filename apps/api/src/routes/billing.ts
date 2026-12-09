import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import {
  type BillingPlanId,
  EARLY_ADOPTER_SEAT_LIMIT,
  estimateMonthlyBill,
  plans,
} from "@leanloop/core";
import { createRepos } from "@leanloop/db";
import { Type } from "@sinclair/typebox";
import {
  cancelSubscription,
  createCheckoutSession,
  createPortalSession,
  handleWebhook,
  isPolarConfigured,
  verifyPolarWebhook,
} from "../services/polar";

const planFeaturesSchema = Type.Object({
  maxProjects: Type.Integer(),
  maxApiKeys: Type.Integer(),
  dataRetention: Type.Integer(),
  replayLab: Type.Boolean(),
  customIntegrations: Type.Boolean(),
  sso: Type.Boolean(),
  support: Type.String(),
});

const planResponseSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  description: Type.String(),
  priceUsd: Type.Number(),
  billingPeriod: Type.String(),
  spansIncluded: Type.Integer(),
  costPerExtraSpan: Type.Number(),
  features: planFeaturesSchema,
});

const subscriptionResponseSchema = Type.Object({
  id: Type.String(),
  planId: Type.String(),
  status: Type.String(),
  currentPeriodEnd: Type.Optional(Type.String({ format: "date-time" })),
  cancelAtPeriodEnd: Type.Boolean(),
  spansUsedThisMonth: Type.Integer(),
});

const usageResponseSchema = Type.Object({
  month: Type.String(),
  planId: Type.String(),
  spansUsed: Type.Integer(),
  spansIncluded: Type.Integer(),
  percentUsed: Type.Number(),
});

const errorSchema = Type.Object({ error: Type.String() });

const planIdSchema = Type.String({
  enum: ["early", "starter", "professional", "enterprise"],
});

function currentMonth(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

function webBaseUrl(): string {
  return process.env.WEB_URL || "http://localhost:3000";
}

export const billingPlugin: FastifyPluginAsyncTypebox = async (fastify) => {
  fastify.get(
    "/v1/billing/plans",
    {
      schema: {
        response: {
          200: Type.Array(planResponseSchema),
        },
      },
    },
    async (_request, reply) => {
      return reply.send(
        Object.values(plans).map((plan) => ({
          id: plan.id,
          name: plan.name,
          description: plan.description,
          priceUsd: plan.priceUsd,
          billingPeriod: plan.billingPeriod,
          spansIncluded: plan.spansIncluded,
          costPerExtraSpan: plan.costPerExtraSpan,
          features: plan.features,
        })),
      );
    },
  );

  fastify.get(
    "/v1/billing/subscription",
    {
      schema: {
        response: {
          200: subscriptionResponseSchema,
          401: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(401).send({ error: "Workspace session required" });
      }

      const repos = createRepos({ workspaceId });
      const [workspace, subscription] = await Promise.all([
        repos.getWorkspace(),
        repos.getBillingSubscription(),
      ]);
      const spansUsed = await repos.getBillingUsage(currentMonth());

      if (!subscription) {
        return reply.send({
          id: "none",
          planId: workspace?.plan ?? "free",
          status: "free",
          cancelAtPeriodEnd: false,
          spansUsedThisMonth: spansUsed,
        });
      }

      return reply.send({
        id: subscription.polarSubscriptionId,
        planId: subscription.planId,
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd?.toISOString(),
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd === "true",
        spansUsedThisMonth: spansUsed,
      });
    },
  );

  fastify.get(
    "/v1/billing/usage",
    {
      schema: {
        response: {
          200: usageResponseSchema,
          401: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(401).send({ error: "Workspace session required" });
      }

      const repos = createRepos({ workspaceId });
      const [workspace, subscription] = await Promise.all([
        repos.getWorkspace(),
        repos.getBillingSubscription(),
      ]);
      const spansUsed = await repos.getBillingUsage(currentMonth());
      const spansIncluded = workspace?.spanQuotaMonthly ?? 100_000;

      return reply.send({
        month: currentMonth(),
        planId: subscription?.planId ?? workspace?.plan ?? "free",
        spansUsed,
        spansIncluded,
        percentUsed: spansIncluded > 0 ? Math.round((spansUsed / spansIncluded) * 1000) / 10 : 0,
      });
    },
  );

  fastify.post(
    "/v1/billing/subscription",
    {
      schema: {
        body: Type.Object({ planId: planIdSchema }),
        response: {
          200: Type.Object({
            checkoutUrl: Type.String(),
            clientSecret: Type.Optional(Type.String()),
          }),
          400: errorSchema,
          401: errorSchema,
          409: errorSchema,
          503: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      const userEmail = request.userEmail;

      if (!workspaceId || !userEmail) {
        return reply.code(401).send({ error: "Workspace session required" });
      }

      if (!isPolarConfigured()) {
        return reply.code(503).send({ error: "Billing is not configured in this environment" });
      }

      const { planId: rawPlanId } = request.body;
      const planId = rawPlanId as BillingPlanId;
      if (planId === "enterprise") {
        return reply.code(400).send({ error: "Enterprise plans are handled by sales" });
      }

      try {
        if (planId === "early") {
          const taken = await createRepos({ workspaceId }).countBillingSubscriptionsByPlan("early");
          if (taken >= EARLY_ADOPTER_SEAT_LIMIT) {
            return reply
              .code(409)
              .send({ error: "All early-adopter seats are taken. Choose Starter." });
          }
        }

        const session = await createCheckoutSession({
          workspaceId,
          email: userEmail,
          planId,
          successUrl: `${webBaseUrl()}/dashboard/billing?checkout=success`,
          returnUrl: `${webBaseUrl()}/dashboard/billing?checkout=cancelled`,
        });
        if (!session.url) {
          return reply.code(503).send({ error: "Polar did not return a checkout URL" });
        }
        return reply.send({ checkoutUrl: session.url });
      } catch (error) {
        request.log.error(
          { errorType: error instanceof Error ? error.name : "unknown" },
          "Checkout failed",
        );
        return reply.code(503).send({ error: "Could not start checkout" });
      }
    },
  );

  fastify.post(
    "/v1/billing/portal",
    {
      schema: {
        body: Type.Optional(Type.Object({ returnUrl: Type.Optional(Type.String()) })),
        response: {
          200: Type.Object({ portalUrl: Type.String() }),
          401: errorSchema,
          404: errorSchema,
          503: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(401).send({ error: "Workspace session required" });
      }
      if (!isPolarConfigured()) {
        return reply.code(503).send({ error: "Billing is not configured in this environment" });
      }

      const returnUrl = request.body?.returnUrl ?? `${webBaseUrl()}/dashboard/billing`;
      try {
        const portalUrl = await createPortalSession(workspaceId, returnUrl);
        if (!portalUrl) {
          return reply.code(404).send({ error: "No Polar customer for this workspace" });
        }
        return reply.send({ portalUrl });
      } catch (error) {
        request.log.error(
          { errorType: error instanceof Error ? error.name : "unknown" },
          "Portal failed",
        );
        return reply.code(503).send({ error: "Could not open the customer portal" });
      }
    },
  );

  fastify.post(
    "/v1/billing/cancel",
    {
      schema: {
        body: Type.Optional(Type.Object({ immediate: Type.Optional(Type.Boolean()) })),
        response: {
          200: Type.Object({ status: Type.String() }),
          401: errorSchema,
          404: errorSchema,
          503: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(401).send({ error: "Workspace session required" });
      }
      if (!isPolarConfigured()) {
        return reply.code(503).send({ error: "Billing is not configured in this environment" });
      }

      try {
        const updated = await cancelSubscription(workspaceId, request.body?.immediate ?? false);
        if (!updated) {
          return reply.code(404).send({ error: "No active subscription" });
        }
        return reply.send({ status: updated.status });
      } catch (error) {
        request.log.error(
          { errorType: error instanceof Error ? error.name : "unknown" },
          "Cancel failed",
        );
        return reply.code(503).send({ error: "Could not cancel the subscription" });
      }
    },
  );

  fastify.get(
    "/v1/billing/estimate",
    {
      schema: {
        querystring: Type.Object({
          planId: planIdSchema,
          projectedSpans: Type.Integer({ minimum: 0 }),
        }),
        response: {
          200: Type.Object({
            basePlanCost: Type.Number(),
            overage: Type.Number(),
            total: Type.Number(),
          }),
          400: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const { planId, projectedSpans } = request.query as {
        planId: string;
        projectedSpans: number;
      };
      if (!(planId in plans)) {
        return reply.code(400).send({ error: "Invalid plan ID" });
      }

      const id = planId as BillingPlanId;
      const estimate = estimateMonthlyBill(id, projectedSpans);
      return reply.send({
        basePlanCost: estimate.basePlanCost,
        overage: estimate.overage,
        total: estimate.total,
      });
    },
  );

  fastify.post(
    "/v1/billing/webhook",
    {
      schema: {
        response: {
          200: Type.Object({ received: Type.Boolean() }),
          400: errorSchema,
          503: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const webhookId = request.headers["webhook-id"];
      const webhookTimestamp = request.headers["webhook-timestamp"];
      const webhookSignature = request.headers["webhook-signature"];

      if (typeof webhookId !== "string" || !webhookId) {
        return reply.code(400).send({ error: "Missing webhook-id header" });
      }
      if (typeof webhookTimestamp !== "string" || !webhookTimestamp) {
        return reply.code(400).send({ error: "Missing webhook-timestamp header" });
      }
      if (typeof webhookSignature !== "string" || !webhookSignature) {
        return reply.code(400).send({ error: "Missing webhook-signature header" });
      }
      if (!request.rawBody) {
        return reply.code(400).send({ error: "Raw request body unavailable" });
      }
      if (!process.env.POLAR_WEBHOOK_SECRET || !isPolarConfigured()) {
        return reply.code(503).send({ error: "Billing webhook is not configured" });
      }

      try {
        const event = await verifyPolarWebhook(request.rawBody, {
          id: webhookId,
          timestamp: webhookTimestamp,
          signature: webhookSignature,
        });
        await handleWebhook(event);
        return reply.send({ received: true });
      } catch (error) {
        request.log.warn(
          { errorType: error instanceof Error ? error.name : "unknown" },
          "Rejected Polar webhook",
        );
        return reply.code(400).send({ error: "Invalid signature" });
      }
    },
  );
};
