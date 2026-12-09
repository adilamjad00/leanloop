import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { findings } from "./analysis";
import { workspaces } from "./auth";
import { users } from "./auth";
import { projects } from "./projects";

export const replayExperiments = pgTable(
  "replay_experiment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    findingId: uuid("finding_id").references(() => findings.id, { onDelete: "set null" }),
    fixRecipe: jsonb("fix_recipe").notNull(),
    sampleSize: integer("sample_size").notNull().default(10),
    judgeModel: text("judge_model").notNull(),
    nonInferiorityMargin: numeric("non_inferiority_margin", { precision: 4, scale: 2 })
      .notNull()
      .default("0.10"),
    budgetUsd: numeric("budget_usd", { precision: 14, scale: 6 }).notNull().default("5"),
    status: text("status").notNull().default("queued"), // queued, running, completed, failed, aborted_budget
    verdict: text("verdict"), // pass, fail, inconclusive
    originalCostUsd: numeric("original_cost_usd", { precision: 14, scale: 6 }),
    candidateCostUsd: numeric("candidate_cost_usd", { precision: 14, scale: 6 }),
    judgeCostUsd: numeric("judge_cost_usd", { precision: 14, scale: 6 }),
    win: integer("win").default(0),
    tie: integer("tie").default(0),
    loss: integer("loss").default(0),
    deterministicFail: integer("deterministic_fail").default(0),
    latencyDeltaMsP50: integer("latency_delta_ms_p50"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_replay_experiment_project").on(table.projectId),
    index("idx_replay_experiment_status").on(table.status),
    index("idx_replay_experiment_finding").on(table.findingId),
  ],
);

export const replayPairs = pgTable(
  "replay_pair",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    experimentId: uuid("experiment_id")
      .notNull()
      .references(() => replayExperiments.id, { onDelete: "cascade" }),
    traceId: text("trace_id").notNull(),
    spanId: text("span_id").notNull(),
    originalOutputRef: text("original_output_ref"), // S3 key
    candidateOutputRef: text("candidate_output_ref"), // S3 key
    originalCostUsd: numeric("original_cost_usd", { precision: 14, scale: 6 }),
    candidateCostUsd: numeric("candidate_cost_usd", { precision: 14, scale: 6 }),
    deterministicResult: text("deterministic_result"), // pass, fail, na
    judgeResult: text("judge_result"), // original, candidate, tie, error
    judgeReason: text("judge_reason"),
    humanOverride: text("human_override"), // original, candidate
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("idx_replay_pair_experiment").on(table.experimentId)],
);
