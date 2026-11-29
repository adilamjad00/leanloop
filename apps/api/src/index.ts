import Fastify, { FastifyInstance } from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import pino from "pino";
import { authPlugin } from "./plugins/auth";
import { rateLimitPlugin } from "./plugins/rate-limit";
import { errorHandler } from "./utils/error-handler";
import { healthRoute } from "./routes/health";
import { ingestRoute } from "./routes/ingest";
import { outcomesRoute } from "./routes/outcomes";
import { filesRoute } from "./routes/files";
import { replayPlugin } from "./routes/replay";
import { billingPlugin } from "./routes/billing";

const logger = pino({
  redact: {
    paths: ["authorization", "apiKey", "request.body", "response.content"],
    remove: true,
  },
});

async function createApp(): Promise<FastifyInstance> {
  const app = Fastify({
    loggerInstance: logger,
  });

  // Register plugins
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    xContentTypeOptions: true,
    xFrameOptions: "DENY",
    xPoweredBy: false,
    referrerPolicy: {
      policy: "strict-origin-when-cross-origin",
    },
  });

  await app.register(cors, {
    origin: true,
  });

  await app.register(authPlugin);
  await app.register(rateLimitPlugin);

  // Register error handler
  app.setErrorHandler(errorHandler);

  // Register routes
  app.register(healthRoute);
  app.register(ingestRoute);
  app.register(outcomesRoute);
  app.register(filesRoute);
  app.register(replayPlugin);
  app.register(billingPlugin);

  return app;
}

async function main() {
  const app = await createApp();

  const port = parseInt(process.env.PORT || "3001", 10);
  const host = process.env.HOST || "0.0.0.0";

  try {
    await app.listen({ port, host });
    logger.info(`🚀 Server running on http://${host}:${port}`);
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
}

main();
