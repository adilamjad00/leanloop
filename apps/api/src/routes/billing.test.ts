import Fastify, { type FastifyRequest } from "fastify";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { authPlugin } from "../plugins/auth";
import { billingPlugin } from "./billing";

const workspaceId = "f78d0020-8303-45ff-846b-197989dac111";
const sessionToken = "a".repeat(64);
const headers = { authorization: `Bearer ${sessionToken}` };

const fake = vi.hoisted(() => ({
  findWorkspaceSession: vi.fn(),
  findActiveApiKey: vi.fn(),
  repos: {
    getWorkspace: vi.fn(),
    getBillingSubscription: vi.fn(),
    getBillingUsage: vi.fn(),
    updateWorkspaceBilling: vi.fn(),
    countBillingSubscriptionsByPlan: vi.fn(),
  },
  createRepos: vi.fn(),
  checkout: vi.fn(),
  portal: vi.fn(),
  cancel: vi.fn(),
  webhook: vi.fn(),
  verify: vi.fn(),
}));

vi.mock("@leanloop/db", () => ({
  findActiveApiKey: fake.findActiveApiKey,
  findWorkspaceSession: fake.findWorkspaceSession,
  createRepos: fake.createRepos,
}));

vi.mock("../services/polar", () => ({
  createCheckoutSession: fake.checkout,
  createPortalSession: fake.portal,
  cancelSubscription: fake.cancel,
  handleWebhook: fake.webhook,
  verifyPolarWebhook: fake.verify,
  isPolarConfigured: () => true,
}));

describe("Billing endpoints", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    process.env.POLAR_WEBHOOK_SECRET = "whsec_test";
    app = Fastify();
    app.addContentTypeParser(
      "application/json",
      { parseAs: "string" },
      (
        request: FastifyRequest,
        body: string,
        done: (error: Error | null, value?: unknown) => void,
      ) => {
        request.rawBody = body as string;
        try {
          done(null, JSON.parse(body as string));
        } catch (error) {
          done(error as Error, undefined);
        }
      },
    );
    await app.register(authPlugin);
    await app.register(billingPlugin);
  });

  beforeEach(() => {
    fake.findWorkspaceSession.mockReset().mockResolvedValue({
      workspaceId,
      userId: "user-1",
      email: "demo@leanloop.local",
      role: "owner",
    });
    fake.createRepos.mockReset().mockReturnValue(fake.repos);
    fake.repos.getWorkspace.mockReset().mockResolvedValue({
      id: workspaceId,
      plan: "starter",
      spanQuotaMonthly: 100_000,
      polarCustomerId: "cust_123",
    });
    fake.repos.getBillingSubscription.mockReset().mockResolvedValue({
      polarSubscriptionId: "sub_123",
      planId: "starter",
      status: "active",
      currentPeriodEnd: new Date("2027-01-01T00:00:00Z"),
      cancelAtPeriodEnd: "false",
    });
    fake.repos.getBillingUsage.mockReset().mockResolvedValue(1_500);
    fake.repos.updateWorkspaceBilling.mockReset().mockResolvedValue(null);
    fake.repos.countBillingSubscriptionsByPlan.mockReset().mockResolvedValue(4);
    fake.checkout.mockReset().mockResolvedValue({ url: "https://polar.sh/checkout/session" });
    fake.portal.mockReset().mockResolvedValue("https://polar.sh/portal/session");
    fake.cancel.mockReset().mockResolvedValue({ status: "active" });
    fake.webhook.mockReset().mockResolvedValue(undefined);
    fake.verify
      .mockReset()
      .mockReturnValue({ id: "evt_1", type: "subscription.updated", data: {} });
  });

  it("lists plans", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/v1/billing/plans",
      headers,
    });

    expect(response.statusCode).toBe(200);
    const plans = response.json();
    expect(plans.map((plan: { id: string }) => plan.id)).toEqual([
      "early",
      "starter",
      "professional",
      "enterprise",
    ]);
    expect(plans[0]).toMatchObject({ id: "early", priceUsd: 15 });
    expect(plans[1]).toMatchObject({ id: "starter", priceUsd: 29 });
  });

  it("requires a workspace session", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/v1/billing/subscription",
    });

    expect(response.statusCode).toBe(401);
    expect(fake.findWorkspaceSession).not.toHaveBeenCalled();
  });

  it("returns the stored subscription", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/v1/billing/subscription",
      headers,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      id: "sub_123",
      planId: "starter",
      status: "active",
      cancelAtPeriodEnd: false,
      spansUsedThisMonth: 1_500,
    });
  });

  it("reports usage against the plan quota", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/v1/billing/usage",
      headers,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      planId: "starter",
      spansUsed: 1_500,
      spansIncluded: 100_000,
      percentUsed: 1.5,
    });
  });

  it("creates a checkout session for a plan", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/subscription",
      headers,
      payload: { planId: "professional" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      checkoutUrl: "https://polar.sh/checkout/session",
    });
    expect(fake.checkout).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceId, planId: "professional" }),
    );
  });

  it("sells the early-adopter plan while seats remain", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/subscription",
      headers,
      payload: { planId: "early" },
    });

    expect(response.statusCode).toBe(200);
    expect(fake.repos.countBillingSubscriptionsByPlan).toHaveBeenCalledWith("early");
    expect(fake.checkout).toHaveBeenCalledWith(expect.objectContaining({ planId: "early" }));
  });

  it("refuses the early-adopter plan when all 30 seats are taken", async () => {
    fake.repos.countBillingSubscriptionsByPlan.mockResolvedValue(30);

    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/subscription",
      headers,
      payload: { planId: "early" },
    });

    expect(response.statusCode).toBe(409);
    expect(fake.checkout).not.toHaveBeenCalled();
  });

  it("routes enterprise plans to sales", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/subscription",
      headers,
      payload: { planId: "enterprise" },
    });

    expect(response.statusCode).toBe(400);
    expect(fake.checkout).not.toHaveBeenCalled();
  });

  it("opens the customer portal", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/portal",
      headers,
      payload: {},
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ portalUrl: "https://polar.sh/portal/session" });
  });

  it("returns 404 when there is no Polar customer", async () => {
    fake.portal.mockResolvedValueOnce(null);

    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/portal",
      headers,
      payload: {},
    });

    expect(response.statusCode).toBe(404);
  });

  it("rejects a webhook without signature headers", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/webhook",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ type: "order.paid" }),
    });

    expect(response.statusCode).toBe(400);
    expect(fake.webhook).not.toHaveBeenCalled();
  });

  it("accepts a signed webhook without a workspace session", async () => {
    const body = JSON.stringify({ type: "order.paid" });
    const response = await app.inject({
      method: "POST",
      url: "/v1/billing/webhook",
      headers: {
        "content-type": "application/json",
        "webhook-id": "msg_1",
        "webhook-timestamp": "1796812800",
        "webhook-signature": "v1,test",
      },
      payload: body,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ received: true });
    expect(fake.findWorkspaceSession).not.toHaveBeenCalled();
    expect(fake.verify).toHaveBeenCalledWith(body, {
      id: "msg_1",
      timestamp: "1796812800",
      signature: "v1,test",
    });
    expect(fake.webhook).toHaveBeenCalledWith({
      id: "evt_1",
      type: "subscription.updated",
      data: {},
    });
  });
});
