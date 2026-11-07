import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { workspaces } from "./auth";

export const projects = pgTable(
  "project",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    payloadMode: text("payload_mode").notNull().default("truncated"), // full, truncated, hash_only
    idleWindowSec: integer("idle_window_sec").notNull().default(60),
    redactionRules: jsonb("redaction_rules"), // [{type: 'regex' | 'path', pattern: string, replace?: string} | {type: 'path', path: string}]
    mutatingTools: text("mutating_tools").array(), // tool names excluded from D2
    detectorConfig: jsonb("detector_config"), // {enabled: [string], configs: {[detectorId]: config}}
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_project_workspace_id").on(table.workspaceId),
    unique("unique_workspace_project_slug").on(table.workspaceId, table.slug),
  ],
);

export const apiKeys = pgTable(
  "api_key",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    prefix: text("prefix").notNull(), // first 12 chars for display
    keyHash: text("key_hash").notNull().unique(), // sha256(key + pepper)
    scopes: text("scopes").array().notNull(), // ingest, read
    lastUsedAt: timestamp("last_used_at"),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_api_key_workspace_id").on(table.workspaceId),
    index("idx_api_key_project_id").on(table.projectId),
    index("idx_api_key_hash").on(table.keyHash),
  ],
);

export const providerCredentials = pgTable(
  "provider_credential",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // openai, anthropic, google, openrouter
    ciphertext: text("ciphertext").notNull(), // AES-256-GCM encrypted key
    dekEncrypted: text("dek_encrypted").notNull(), // DEK wrapped by KEK
    last4: text("last4"), // display only
    createdBy: uuid("created_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_provider_credential_workspace_id").on(table.workspaceId),
    index("idx_provider_credential_project_id").on(table.projectId),
  ],
);
