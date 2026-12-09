import type { FastifyInstance } from "fastify";

export async function healthRoute(app: FastifyInstance) {
  app.get("/v1/health", async (_request, _reply) => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  });
}
