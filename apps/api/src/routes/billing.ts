import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { Type } from "@sinclair/typebox";
import { createRepos } from "@leanloop/db";
import {
  createStripeCustomer,
  createSubscription,
  updateSubscription,
  cancelSubscription,
  createPortalSession,
  verifyWebhookSignature,
  handleWebhook,
} from "../services/stripe";
import { getPlan, calculateMonthlyCost, estimateMonthlyBill } from "@leanloop/core";

const planResponseSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  priceUsd: Type.Number(),
  spansIncluded: Type.Integer(),
  features: Type.Object({}),
});

const subscriptionResponseSchema = Type.Object({
  id: Type.String(),
  planId: Type.String(),
  status: Type.String(),
  currentPeriodEnd: Type.Optional(Type.String({ format: "date-time" })),
  spansUsedThisMonth: Type.Integer(),
});

export const billingPlugin: FastifyPluginAsyncTypebox = async (fastify) => {
  // GET /v1/billing/plans - List available plans
  fastify.get(
    "/v1/billing/plans",
    {
      schema: {
        response: {
          200: Type.Array(planResponseSchema),
        },
      },
    },
    async (request, reply) => {
      const plans = [
        {
          id: "starter",
          name: "Starter",
          priceUsd: 29,
          spansIncluded: 100_000,
          features: { support: "community", replayLab: false },
        },
        {
          id: "professional",
          name: "Professional",
          priceUsd: 99,
          spansIncluded: 1_000_000,
          features: { support: "email", replayLab: true },
        },
        {
          id: "enterprise",
          name: "Enterprise",
          priceUsd: 0,
          spansIncluded: 10_000_000,
          features: { support: "priority", replayLab: true },
        },
      ];

      return reply.send(plans);
    },
  );

  // GET /v1/billing/subscription - Get workspace subscription
  fastify.get(
    "/v1/billing/subscription",
    {
      schema: {
        querystring: Type.Object({
          projectId: Type.String({ format: "uuid" }),
        }),
        response: {
          200: subscriptionResponseSchema,
          404: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;

      if (!workspaceId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { projectId } = request.query as { projectId: string };
      const repos = createRepos({ workspaceId });

      // Verify project ownership
      const project = await repos.getProject(projectId);
      if (!project) {
        return reply.code(404).send({ error: "Project not found" });
      }

      // For now, return a trial subscription
      // TODO: Query actual subscription from database
      return reply.send({
        id: "sub_trial",
        planId: "starter",
        status: "trialing",
        currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        spansUsedThisMonth: 0,
      });
    },
  );

  // POST /v1/billing/subscription - Create or upgrade subscription
  fastify.post(
    "/v1/billing/subscription",
    {
      schema: {
        body: Type.Object({
          planId: Type.String({ enum: ["starter", "professional", "enterprise"] }),
        }),
        response: {
          200: Type.Object({
            clientSecret: Type.String(),
            checkoutUrl: Type.Optional(Type.String()),
          }),
          400: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      const userEmail = request.userEmail;

      if (!workspaceId || !userEmail) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { planId } = request.body as { planId: string };

      try {
        const plan = getPlan(planId as any);

        // Create Stripe customer
        const customer = await createStripeCustomer(userEmail, workspaceId);

        // Create subscription
        const subscription = await createSubscription(
          customer.id,
          plan.stripePriceId,
          workspaceId,
        );

        // TODO: Store subscription in database

        return reply.send({
          clientSecret: "checkout_secret",
          checkoutUrl: `https://checkout.stripe.com/pay/${subscription.id}`,
        });
      } catch (error) {
        return reply.code(400).send({ error: "Failed to create subscription" });
      }
    },
  );

  // POST /v1/billing/portal - Get customer portal URL
  fastify.post(
    "/v1/billing/portal",
    {
      schema: {
        response: {
          200: Type.Object({ portalUrl: Type.String() }),
          404: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;

      if (!workspaceId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const repos = createRepos({ workspaceId });

      // TODO: Get Stripe customer ID from database
      const customerId = "cus_placeholder";
      const returnUrl = `${process.env.WEB_URL || "http://localhost:3000"}/dashboard/billing`;

      try {
        const portalUrl = await createPortalSession(customerId, returnUrl);
        return reply.send({ portalUrl });
      } catch (error) {
        return reply.code(404).send({ error: "Subscription not found" });
      }
    },
  );

  // GET /v1/billing/estimate - Estimate bill for projected spans
  fastify.get(
    "/v1/billing/estimate",
    {
      schema: {
        querystring: Type.Object({
          planId: Type.String({ enum: ["starter", "professional", "enterprise"] }),
          projectedSpans: Type.Integer({ minimum: 0 }),
        }),
        response: {
          200: Type.Object({
            basePlanCost: Type.Number(),
            overage: Type.Number(),
            total: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { planId, projectedSpans } = request.query as {
        planId: string;
        projectedSpans: number;
      };

      try {
        const estimate = estimateMonthlyBill(planId as any, projectedSpans);
        return reply.send({
          basePlanCost: estimate.basePlanCost,
          overage: estimate.overage,
          total: estimate.total,
        });
      } catch (error) {
        return reply.code(400).send({ error: "Invalid plan ID" });
      }
    },
  );

  // POST /v1/billing/webhook - Stripe webhook
  fastify.post(
    "/v1/billing/webhook",
    {
      schema: {
        response: {
          200: Type.Object({ received: Type.Boolean() }),
          400: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const signature = request.headers["stripe-signature"] as string;
      const body = request.rawBody as string;

      if (!signature) {
        return reply.code(400).send({ error: "Missing signature" });
      }

      try {
        const event = verifyWebhookSignature(body, signature);
        await handleWebhook(event);
        return reply.send({ received: true });
      } catch (error) {
        return reply.code(400).send({ error: "Invalid signature" });
      }
    },
  );
};
