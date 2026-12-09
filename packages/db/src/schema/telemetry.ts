import {
  bigint,
  boolean,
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

export const traces = pgTable(
  "trace",
  {
    id: uuid("id").primaryKey().defaultRandom(), // internal id
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    traceId: text("trace_id").notNull(), // external id
    taskType: text("task_type"),
    externalTaskId: text("external_task_id"), // for late linking
    agentName: text("agent_name"),
    firstSeenAt: timestamp("first_seen_at").notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
    assembledAt: timestamp("assembled_at"),
    spanCount: integer("span_count").notNull().default(0),
    totalCostUsd: numeric("total_cost_usd", { precision: 14, scale: 6 }).notNull().default("0"),
    inputTokens: bigint("input_tokens", { mode: "number" }),
    outputTokens: bigint("output_tokens", { mode: "number" }),
    cacheReadTokens: bigint("cache_read_tokens", { mode: "number" }),
    cacheWriteTokens: bigint("cache_write_tokens", { mode: "number" }),
    durationMs: integer("duration_ms"),
    models: text("models").array(),
    outcome: text("outcome").default("unknown"), // success, failure, unknown
    outcomeSource: text("outcome_source"), // sdk, event, rule, inferred
    outcomeScore: numeric("outcome_score", { precision: 4, scale: 3 }),
    hasError: boolean("has_error").notNull().default(false),
    environment: text("environment").notNull().default("production"),
    release: text("release"),
  },
  (table) => [
    index("idx_trace_project_first_seen").on(table.projectId, table.firstSeenAt),
    index("idx_trace_project_task_type").on(table.projectId, table.taskType, table.firstSeenAt),
    index("idx_trace_external_task_id").on(table.projectId, table.externalTaskId),
    index("idx_trace_assembled_null").on(table.assembledAt),
    unique("unique_project_trace_id").on(table.projectId, table.traceId),
  ],
);

export const spans = pgTable(
  "span",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    traceId: text("trace_id").notNull(),
    spanId: text("span_id").notNull(),
    parentSpanId: text("parent_span_id"),
    kind: text("kind").notNull(), // llm, tool, retrieval, agent, chain, embedding, custom
    name: text("name").notNull(),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
    status: text("status").notNull().default("ok"), // ok, error
    errorClass: text("error_class"),
    provider: text("provider"),
    model: text("model"), // normalized
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    cacheReadTokens: integer("cache_read_tokens"),
    cacheWriteTokens: integer("cache_write_tokens"),
    reasoningTokens: integer("reasoning_tokens"),
    costUsd: numeric("cost_usd", { precision: 14, scale: 6 }),
    costSource: text("cost_source").notNull().default("unknown"), // reported, computed, unknown
    inputHash: text("input_hash"),
    outputHash: text("output_hash"),
    messageHashes: text("message_hashes").array(),
    toolDefsHash: text("tool_defs_hash"),
    toolDefs: jsonb("tool_defs"), // [{name: string, tokens: number}]
    toolCalls: jsonb("tool_calls"), // [{name: string, argsHash: string}]
    toolArgsHash: text("tool_args_hash"),
    resultTokens: integer("result_tokens"),
    payloadRef: text("payload_ref"), // S3 key
    payloadPreview: text("payload_preview"), // first 500 chars
    attributes: jsonb("attributes"), // max 8KB filtered attributes
  },
  (table) => [
    index("idx_span_project_trace").on(table.projectId, table.traceId),
    index("idx_span_project_name_start").on(table.projectId, table.name, table.startTime),
  ],
);

export const outcomeEvents = pgTable(
  "outcome_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    traceId: text("trace_id"),
    externalTaskId: text("external_task_id"),
    outcome: text("outcome").notNull(), // success, failure
    score: numeric("score", { precision: 4, scale: 3 }),
    reason: text("reason"),
    receivedAt: timestamp("received_at").notNull().defaultNow(),
    appliedAt: timestamp("applied_at"),
  },
  (table) => [
    index("idx_outcome_event_project").on(table.projectId),
    index("idx_outcome_event_trace_id").on(table.traceId),
    index("idx_outcome_event_external_task_id").on(table.externalTaskId),
  ],
);

export const outcomeRules = pgTable(
  "outcome_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    taskType: text("task_type"),
    rule: jsonb("rule").notNull(), // {type: 'contains' | 'regex' | 'json_schema' | 'webhook', ...}
    outcomeOnMatch: text("outcome_on_match").notNull(), // success, failure
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_outcome_rule_project").on(table.projectId)],
);
