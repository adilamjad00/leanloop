import {
  bigint,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { workspaces } from "./auth";
import { projects } from "./projects";

export const detectorHits = pgTable(
  "detector_hit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    traceId: text("trace_id").notNull(),
    detectorId: text("detector_id").notNull(), // D1_LOOP, etc.
    detectorVersion: integer("detector_version").notNull(),
    fingerprint: text("fingerprint").notNull(),
    severity: text("severity").notNull(), // low, medium, high
    wastedCostUsd: numeric("wasted_cost_usd", { precision: 14, scale: 6 }).notNull().default("0"),
    wastedTokens: bigint("wasted_tokens", { mode: "number" }).default(0),
    evidenceSpanIds: text("evidence_span_ids").array(),
    details: jsonb("details"),
    fixRecipe: jsonb("fix_recipe"),
    taskType: text("task_type"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_detector_hit_project_detector_fingerprint").on(
      table.projectId,
      table.detectorId,
      table.fingerprint,
      table.createdAt,
    ),
  ],
);

export const findings = pgTable(
  "finding",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    detectorId: text("detector_id").notNull(),
    fingerprint: text("fingerprint").notNull(),
    title: text("title").notNull(),
    status: text("status").notNull().default("open"), // open, accepted, dismissed, fixed, verified
    dismissReason: text("dismiss_reason"),
    occurrences30d: integer("occurrences_30d").notNull().default(0),
    affectedTaskTypes: text("affected_task_types").array(),
    wastedCost7dUsd: numeric("wasted_cost_7d_usd", { precision: 14, scale: 6 })
      .notNull()
      .default("0"),
    estMonthlySavingsUsd: numeric("est_monthly_savings_usd", { precision: 14, scale: 6 })
      .notNull()
      .default("0"),
    cpstDeltaUsd: numeric("cpst_delta_usd", { precision: 14, scale: 6 }),
    confidence: text("confidence").notNull().default("low"), // low, medium, high
    impactMethod: text("impact_method"), // human-readable formula
    fixRecipe: jsonb("fix_recipe"),
    sampleTraceIds: text("sample_trace_ids").array(),
    explanationMd: text("explanation_md"),
    firstSeenAt: timestamp("first_seen_at").notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
    fixedAt: timestamp("fixed_at"),
    verifiedAt: timestamp("verified_at"),
    verifiedSavingsUsd: numeric("verified_savings_usd", { precision: 14, scale: 6 }),
  },
  (table) => [
    index("idx_finding_project_detector").on(table.projectId, table.detectorId),
    index("idx_finding_status").on(table.status),
    unique("unique_project_detector_fingerprint").on(
      table.projectId,
      table.detectorId,
      table.fingerprint,
    ),
  ],
);

export const cpstDaily = pgTable(
  "cpst_daily",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    taskType: text("task_type").notNull().default(""), // empty string for all
    model: text("model").notNull().default(""), // empty string for all
    traces: integer("traces").notNull().default(0),
    successes: integer("successes").notNull().default(0),
    failures: integer("failures").notNull().default(0),
    unknown: integer("unknown").notNull().default(0),
    totalCostUsd: numeric("total_cost_usd", { precision: 14, scale: 6 }).notNull().default("0"),
    successCostUsd: numeric("success_cost_usd", { precision: 14, scale: 6 }).notNull().default("0"),
    cpstUsd: numeric("cpst_usd", { precision: 14, scale: 6 }),
    dirty: integer("dirty").notNull().default(0), // bool as int for easy filtering
  },
  (table) => [
    index("idx_cpst_daily_project_day").on(table.projectId, table.day),
    unique("unique_cpst_daily_project_day_task_model").on(
      table.projectId,
      table.day,
      table.taskType,
      table.model,
    ),
  ],
);
