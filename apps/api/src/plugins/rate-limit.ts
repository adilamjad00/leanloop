import { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { createClient } from "redis";

export const rateLimitPlugin = fp<{}>(async (app: FastifyInstance) => {
  const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
  const redis = createClient({ url: redisUrl });

  redis.on("error", (err) => app.log.error("Redis error:", err));
  await redis.connect();

  app.addHook("onRequest", async (request, reply) => {
    const apiKey = request.headers.authorization?.slice(7);
    if (!apiKey) {
      return; // Public endpoints, no rate limit
    }

    const key = `rate-limit:${apiKey}`;
    const limit = 1000; // requests per minute
    const window = 60; // seconds

    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, window);
    }

    if (current > limit) {
      return reply.code(429).send({
        error: "Rate limit exceeded",
        retryAfter: window,
      });
    }
  });

  app.addHook("onClose", async () => {
    await redis.disconnect();
  });
});
