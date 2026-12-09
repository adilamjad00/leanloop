import { createHash } from "node:crypto";
import fp from "fastify-plugin";
import { createClient } from "redis";
import { bearerToken } from "./auth";

const incrementWithExpiry = `
  local n = redis.call('INCR', KEYS[1])
  if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
  return n
`;

export const rateLimitPlugin = fp(async (app) => {
  const redis = createClient({ url: process.env.REDIS_URL || "redis://localhost:6379" });
  redis.on("error", () => app.log.error("Rate limit Redis connection failed"));
  await redis.connect();

  app.addHook("onRequest", async (request, reply) => {
    if (request.routeOptions.url === "/v1/health") return;
    const token = bearerToken(request);
    const subject = token ? `token:${token}` : `ip:${request.ip}`;
    const key = `rate-limit:${createHash("sha256").update(subject).digest("hex")}`;
    const window = 60;
    const limit = token ? 1000 : 120;
    const current = await redis.eval(incrementWithExpiry, {
      keys: [key],
      arguments: [String(window)],
    });
    if (Number(current) > limit) {
      return reply
        .header("Retry-After", String(window))
        .code(429)
        .send({ error: "Rate limit exceeded" });
    }
  });
  app.addHook("onClose", async () => {
    await redis.close();
  });
});
