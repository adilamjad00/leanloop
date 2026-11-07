import {
  bigint,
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

export const usageCounters = pgTable(
  "usage_counter",
  {
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    month: text("month").notNull(), // YYYY-MM
    spansIngested: bigint("spans_ingested", { mode: "number" }).notNull().default(0),
    replaysRun: integer("replays_run").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    unique("unique_usage_counter_workspace_month").on(table.workspaceId, table.month),
    index("idx_usage_counter_workspace").on(table.workspaceId),
  ],
);

export const auditLogs = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    action: text("action").notNull(), // create_project, create_api_key, run_replay, etc.
    resourceType: text("resource_type"), // project, api_key, replay_experiment
    resourceId: text("resource_id"),
    userId: text("user_id"),
    details: jsonb("details"), // action-specific data (sanitized, no secrets)
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_audit_log_workspace").on(table.workspaceId),
    index("idx_audit_log_user").on(table.userId),
    index("idx_audit_log_created_at").on(table.createdAt),
  ],
);

export const alertRules = pgTable(
  "alert_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    condition: jsonb("condition").notNull(), // {detector: string, threshold: number, type: 'occurrences' | 'savings'}
    notificationChannels: text("notification_channels").array(), // email, slack, webhook
    enabled: integer("enabled").notNull().default(1),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_alert_rule_workspace").on(table.workspaceId)],
);
