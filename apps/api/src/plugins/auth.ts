import { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { createHash } from "crypto";
import { createRepos } from "@leanloop/db";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";

export interface AuthRequest {
  apiKeyId?: string;
  workspaceId?: string;
  projectId?: string;
  scopes?: string[];
}

export const authPlugin = fp<{}>(async (app: FastifyInstance) => {
  app.decorate("authenticateApiKey", authenticateApiKey);

  app.addHook("preHandler", async (request, reply) => {
    const publicRoutes = ["/v1/health"];
    if (publicRoutes.includes(request.url)) {
      return;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ error: "Unauthorized: missing API key" });
    }

    const apiKey = authHeader.slice(7);
    const keyHash = createHash("sha256")
      .update(apiKey + pepper)
      .digest("hex");

    try {
      // TODO: Get workspace from metadata or context
      // For now, we'll need to implement workspace resolution
      // This will be done when we integrate with actual ingest flow

      request.apiKey = { hash: keyHash, raw: apiKey };
    } catch (error) {
      return reply.code(401).send({ error: "Unauthorized: invalid API key" });
    }
  });
});

async function authenticateApiKey(
  this: FastifyInstance,
  apiKeyHash: string,
): Promise<AuthRequest | null> {
  // TODO: Implement Redis caching
  // TODO: Validate against database
  return null;
}

declare global {
  namespace FastifyInstance {
    interface FastifyRequest {
      apiKey?: {
        hash: string;
        raw: string;
      };
    }
  }
}
