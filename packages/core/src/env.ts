import { z } from "zod";

const envString = z.string().min(1);
const envUrl = z.string().url();
const envBase64 = z.string().regex(/^[A-Za-z0-9+/]*={0,2}$/, "Invalid base64");

const commonSchema = z.object({
  // Required: database
  DATABASE_URL: envString.describe("PostgreSQL connection string"),

  // Required: cache and queue
  REDIS_URL: envString.describe("Redis connection URL"),

  // Required: object storage
  S3_ENDPOINT: envUrl.describe("S3-compatible endpoint (MinIO locally)"),
  S3_ACCESS_KEY: envString.describe("S3 access key"),
  S3_SECRET_KEY: envString.describe("S3 secret key"),
  S3_BUCKET: envString.describe("S3 bucket name"),
  S3_REGION: envString.default("us-east-1").describe("S3 region"),

  // Required: encryption
  KEK_BASE64: envBase64.describe("Base64-encoded key encryption key (32 bytes)"),

  // Required: auth
  API_KEY_PEPPER: envString.describe("Pepper for API key hashing"),
  BETTER_AUTH_SECRET: envString.describe("Secret for Better Auth sessions"),

  // Optional: email
  RESEND_API_KEY: z.string().optional().describe("Resend API key (for email, optional locally)"),

  // Optional: observability
  SENTRY_DSN: z.string().optional().describe("Sentry DSN for error tracking"),

  // Runtime
  NODE_ENV: z.enum(["development", "staging", "production"]).default("development"),
});

export type Environment = z.infer<typeof commonSchema>;

function parseEnv(env: Record<string, string | undefined>): Environment {
  const result = commonSchema.safeParse(env);

  if (!result.success) {
    const missing = result.error.issues
      .filter((issue) => issue.code === "invalid_type" && issue.expected === "string")
      .map((issue) => issue.path.join("."));

    const errors = result.error.issues
      .filter((issue) => issue.code !== "invalid_type")
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`);

    const message = [
      "Invalid or missing environment variables:",
      ...(missing.length > 0 ? [`Missing: ${missing.join(", ")}`] : []),
      ...(errors.length > 0 ? errors : []),
    ].join("\n");

    throw new Error(message);
  }

  return result.data;
}

let cachedEnv: Environment | null = null;

function getEnv(): Environment {
  if (cachedEnv) {
    return cachedEnv;
  }
  cachedEnv = parseEnv(process.env);
  return cachedEnv;
}

export function loadEnv(): Environment {
  return getEnv();
}

// App-specific loaders that document required and optional vars per context

export function loadApiEnv(): Environment {
  return getEnv();
}

export function loadWebEnv(): Omit<Environment, "API_KEY_PEPPER"> {
  const env = getEnv();
  return {
    DATABASE_URL: env.DATABASE_URL,
    REDIS_URL: env.REDIS_URL,
    S3_ENDPOINT: env.S3_ENDPOINT,
    S3_ACCESS_KEY: env.S3_ACCESS_KEY,
    S3_SECRET_KEY: env.S3_SECRET_KEY,
    S3_BUCKET: env.S3_BUCKET,
    S3_REGION: env.S3_REGION,
    KEK_BASE64: env.KEK_BASE64,
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET,
    RESEND_API_KEY: env.RESEND_API_KEY,
    SENTRY_DSN: env.SENTRY_DSN,
    NODE_ENV: env.NODE_ENV,
  };
}

export function loadWorkerEnv(): Environment {
  return getEnv();
}

export function loadCliEnv(): Omit<
  Environment,
  "API_KEY_PEPPER" | "BETTER_AUTH_SECRET" | "RESEND_API_KEY"
> {
  const env = getEnv();
  return {
    DATABASE_URL: env.DATABASE_URL,
    REDIS_URL: env.REDIS_URL,
    S3_ENDPOINT: env.S3_ENDPOINT,
    S3_ACCESS_KEY: env.S3_ACCESS_KEY,
    S3_SECRET_KEY: env.S3_SECRET_KEY,
    S3_BUCKET: env.S3_BUCKET,
    S3_REGION: env.S3_REGION,
    KEK_BASE64: env.KEK_BASE64,
    SENTRY_DSN: env.SENTRY_DSN,
    NODE_ENV: env.NODE_ENV,
  };
}
