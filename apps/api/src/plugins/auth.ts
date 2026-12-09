import { createHash } from "node:crypto";
import { findActiveApiKey, findWorkspaceSession } from "@leanloop/db";
import type { FastifyRequest } from "fastify";
import fp from "fastify-plugin";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";
const billingWebhookPath = "/v1/billing/webhook";

declare module "fastify" {
  interface FastifyRequest {
    projectKey: Awaited<ReturnType<typeof findActiveApiKey>> | null;
    workspaceId: string | null;
    userId: string | null;
    userEmail: string | null;
    workspaceRole: string | null;
    rawBody: string | null;
  }
}

export function bearerToken(request: FastifyRequest) {
  const value = request.headers.authorization;
  return value?.startsWith("Bearer ") ? value.slice(7) : null;
}

export const authPlugin = fp(async (app) => {
  app.decorateRequest("projectKey", null);
  app.decorateRequest("workspaceId", null);
  app.decorateRequest("userId", null);
  app.decorateRequest("userEmail", null);
  app.decorateRequest("workspaceRole", null);
  app.decorateRequest("rawBody", null);

  app.addHook("preHandler", async (request, reply) => {
    const path = request.routeOptions.url;
    if (path === "/v1/health") return;
    // Polar cannot present a workspace session; the handler verifies the
    // signature against the raw body instead.
    if (path === billingWebhookPath) return;

    const token = bearerToken(request);
    if (!token) return reply.code(401).send({ error: "Bearer authorization required" });

    if (path?.startsWith("/v1/replay/") || path?.startsWith("/v1/billing/")) {
      const hash = createHash("sha256").update(token).digest("hex");
      const session = await findWorkspaceSession(hash);
      if (!session) return reply.code(401).send({ error: "Workspace session required" });
      request.workspaceId = session.workspaceId;
      request.userId = session.userId;
      request.userEmail = session.email;
      request.workspaceRole = session.role;
      return;
    }

    const key = await findActiveApiKey(
      createHash("sha256")
        .update(token + pepper)
        .digest("hex"),
    );
    if (!key?.projectId) return reply.code(401).send({ error: "Valid project API key required" });
    request.projectKey = key;
  });
});
