import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify from "fastify";
import pino from "pino";
import { authPlugin } from "./plugins/auth";
import { rateLimitPlugin } from "./plugins/rate-limit";
import { billingPlugin } from "./routes/billing";
import { filesRoute } from "./routes/files";
import { healthRoute } from "./routes/health";
import { ingestRoute } from "./routes/ingest";
import { outcomesRoute } from "./routes/outcomes";
import { replayPlugin } from "./routes/replay";
import { errorHandler } from "./utils/error-handler";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "authorization",
      "apiKey",
      "req.headers.authorization",
      "req.headers.cookie",
      "request.body",
      "response.content",
    ],
    remove: true,
  },
});

async function createApp() {
  const app = Fastify({
    loggerInstance: logger,
    disableRequestLogging: process.env.API_REQUEST_LOGGING !== "true",
  });

  // Polar needs the exact raw body to verify webhook signatures. Only keep it
  // for the webhook route so normal span payloads are not retained in memory.
  app.addContentTypeParser("application/json", { parseAs: "string" }, (request, body, done) => {
    if (request.url.startsWith("/v1/billing/webhook")) {
      request.rawBody = body as string;
    }
    if (body === "" || body === undefined) {
      done(null, undefined);
      return;
    }
    try {
      done(null, JSON.parse(body as string));
    } catch (error) {
      done(error as Error, undefined);
    }
  });

  // OTLP exporters send protobuf bodies by default. Keep them as raw bytes so
  // the OTLP decoder can read the wire format directly.
  app.addContentTypeParser(
    ["application/x-protobuf", "application/protobuf"],
    { parseAs: "buffer" },
    (_request, body, done) => done(null, body),
  );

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
    frameguard: { action: "deny" },
    xPoweredBy: false,
    referrerPolicy: {
      policy: "strict-origin-when-cross-origin",
    },
  });

  await app.register(cors, {
    origin: (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  });

  await app.register(rateLimitPlugin);
  await app.register(authPlugin);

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

  const port = Number.parseInt(process.env.PORT || "3001", 10);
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
