/**
 * Seeds a realistic demo workspace so the dashboard can be explored locally.
 *
 * Creates "Halcyon Labs" with three agent projects, 30 days of traces and spans,
 * and the findings the detectors would surface. Safe to re-run: demo telemetry
 * is replaced each time, other workspaces are untouched.
 *
 * Usage: pnpm --filter @leanloop/db db:seed:demo
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const FALLBACK_URL = "postgres://postgres:postgres@localhost:5432/leanloop";
const DATABASE_URL = process.env.DATABASE_URL ?? FALLBACK_URL;

const WORKSPACE = {
  name: "Halcyon Labs",
  slug: "halcyon-labs",
  plan: "professional",
};

type ProjectSeed = {
  name: string;
  slug: string;
  tasks: { type: string; weight: number; baseCost: number }[];
};

const PROJECTS: ProjectSeed[] = [
  {
    name: "Atlas Support",
    slug: "atlas-support",
    tasks: [
      { type: "support_triage", weight: 0.46, baseCost: 0.021 },
      { type: "refund_request", weight: 0.22, baseCost: 0.044 },
      { type: "escalation_summary", weight: 0.32, baseCost: 0.036 },
    ],
  },
  {
    name: "Scribe Research",
    slug: "scribe-research",
    tasks: [
      { type: "doc_summarize", weight: 0.5, baseCost: 0.058 },
      { type: "research_brief", weight: 0.3, baseCost: 0.081 },
      { type: "citation_check", weight: 0.2, baseCost: 0.019 },
    ],
  },
  {
    name: "Prism QA",
    slug: "prism-qa",
    tasks: [
      { type: "code_review", weight: 0.55, baseCost: 0.063 },
      { type: "test_plan", weight: 0.3, baseCost: 0.048 },
      { type: "bug_triage", weight: 0.15, baseCost: 0.027 },
    ],
  },
];

const MODELS = [
  { name: "gpt-4o-mini", provider: "openai", weight: 0.46 },
  { name: "claude-3-5-sonnet", provider: "anthropic", weight: 0.26 },
  { name: "gpt-4o", provider: "openai", weight: 0.19 },
  { name: "o4-mini", provider: "openai", weight: 0.09 },
];

const TOOLS = ["search_kb", "lookup_customer", "run_query", "send_email", "fetch_page"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261110);

// Demo spans use short, readable token counts. A realistic agent run costs
// several dollars, so scale provider cost up to keep CPST and recoverable
// savings in a believable relationship.
const COST_SCALE = 8;

function pick<T>(items: T[]): T {
  const item = items[Math.floor(rand() * items.length)];
  if (item === undefined) throw new Error("Cannot pick from an empty list");
  return item;
}

function pickModel() {
  const roll = rand();
  let acc = 0;
  for (const model of MODELS) {
    acc += model.weight;
    if (roll <= acc) return model;
  }
  const fallback = MODELS[0];
  if (!fallback) throw new Error("No models configured");
  return fallback;
}

function pickTask(project: ProjectSeed) {
  const roll = rand();
  let acc = 0;
  for (const task of project.tasks) {
    acc += task.weight;
    if (roll <= acc) return task;
  }
  const fallback = project.tasks[0];
  if (!fallback) throw new Error("Project has no tasks");
  return fallback;
}

function cost(value: number): string {
  return value.toFixed(6);
}

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const db = drizzle(pool, { schema });

  try {
    console.log("🌱 Seeding demo workspace...");

    const workspaceId = randomUUID();
    await db
      .insert(schema.organizations)
      .values({ id: workspaceId, name: WORKSPACE.name, slug: WORKSPACE.slug })
      .onConflictDoNothing({ target: schema.organizations.slug });

    const [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, WORKSPACE.slug))
      .limit(1);

    if (!org) throw new Error("Could not create demo organization");

    await db
      .insert(schema.workspaces)
      .values({
        id: org.id,
        plan: WORKSPACE.plan,
        spanQuotaMonthly: 1_000_000,
      })
      .onConflictDoNothing();

    for (const project of PROJECTS) {
      await db
        .insert(schema.projects)
        .values({
          workspaceId: org.id,
          name: project.name,
          slug: project.slug,
          payloadMode: "truncated",
          idleWindowSec: 90,
          detectorConfig: {
            enabled: [
              "D1_LOOP",
              "D2_REDUNDANT_TOOL_CALL",
              "D3_UNCACHED_PREFIX",
              "D4_OVERSIZED_MODEL",
              "D5_TRAJECTORY_BLOAT",
              "D6_OVERSIZED_TOOL_RESULT",
              "D7_UNUSED_TOOL_DEFS",
              "D8_RETRY_STORM",
            ],
          },
        })
        .onConflictDoNothing();
    }

    const projectRows = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.workspaceId, org.id));

    const projectBySlug = new Map(projectRows.map((row) => [row.slug, row]));

    // Replace previous demo telemetry for this workspace. Delete the whole
    // demo workspace history (not only `demo-%` ids) so re-running the seed on
    // a later date cannot leave stale traces outside the 30-day report window.
    await db.delete(schema.spans).where(eq(schema.spans.workspaceId, org.id));
    await db.delete(schema.traces).where(eq(schema.traces.workspaceId, org.id));
    await db.delete(schema.findings).where(eq(schema.findings.workspaceId, org.id));

    const now = Date.now();
    const traceValues: (typeof schema.traces.$inferInsert)[] = [];
    const spanValues: (typeof schema.spans.$inferInsert)[] = [];

    for (let day = 29; day >= 0; day -= 1) {
      const dayStart = now - day * 86_400_000;
      const weekday = new Date(dayStart).getUTCDay();
      const weekendFactor = weekday === 0 || weekday === 6 ? 0.62 : 1;
      const growth = 1 + (29 - day) * 0.012;
      const count = Math.round((52 + rand() * 26) * weekendFactor * growth);

      for (let i = 0; i < count; i += 1) {
        const project = pick(PROJECTS);
        const projectRow = projectBySlug.get(project.slug);
        if (!projectRow) continue;

        const task = pickTask(project);
        const model = pickModel();
        const minuteOfDay = Math.floor(rand() * 1_440);
        const at = new Date(dayStart - (dayStart % 86_400_000) + minuteOfDay * 60_000);
        if (at.getTime() > now) at.setTime(now - Math.floor(rand() * 3_600_000));
        // Keep a handful of runs inside the live window so the overview reflects current activity.
        if (day === 0 && i < 14) at.setTime(now - Math.floor(rand() * 600_000));

        const loop = rand() < 0.028;
        const retry = !loop && rand() < 0.02;
        const costUsd =
          task.baseCost *
          (0.65 + rand() * 0.9) *
          (model.name === "gpt-4o" ? 1.35 : 1) *
          (loop ? 3.8 : 1) *
          (retry ? 1.7 : 1) *
          COST_SCALE;

        const outcomeRoll = rand();
        const outcome =
          outcomeRoll < 0.938 ? "success" : outcomeRoll < 0.976 ? "failure" : "unknown";
        const durationMs = Math.round((loop ? 92_000 : 8_000) + rand() * (loop ? 100_000 : 46_000));
        const spanCount = loop ? 18 + Math.floor(rand() * 10) : 4 + Math.floor(rand() * 8);
        const traceId = `demo-${day}-${i}`;

        const models = [model.name];
        if (project.slug === "scribe-research" && rand() < 0.4) {
          models.push("text-embedding-3-small");
        }

        traceValues.push({
          workspaceId: org.id,
          projectId: projectRow.id,
          traceId,
          taskType: task.type,
          externalTaskId: `${project.slug}-${day}-${i}`,
          agentName: project.name,
          firstSeenAt: at,
          lastSeenAt: new Date(at.getTime() + durationMs),
          assembledAt: new Date(at.getTime() + durationMs + 1_000),
          spanCount,
          totalCostUsd: cost(costUsd),
          inputTokens: Math.round(2_400 + rand() * 18_000),
          outputTokens: Math.round(180 + rand() * 2_400),
          cacheReadTokens: rand() < 0.34 ? Math.round(rand() * 8_000) : 0,
          cacheWriteTokens: rand() < 0.18 ? Math.round(rand() * 3_000) : 0,
          durationMs,
          models,
          outcome,
          outcomeSource: "sdk",
          outcomeScore: outcome === "success" ? "0.980" : outcome === "failure" ? "0.120" : null,
          hasError: outcome === "failure",
          environment: "production",
          release: `v2.${(day % 14) + 1}.0`,
        });

        for (let s = 0; s < spanCount; s += 1) {
          const isLlm = s % 3 !== 1;
          const kind = isLlm ? "llm" : s % 2 === 0 ? "tool" : "retrieval";
          const spanModel = isLlm ? (rand() < 0.82 ? model.name : pick(MODELS).name) : null;
          const start = at.getTime() + Math.round((s / spanCount) * durationMs);
          const spanDuration = Math.max(120, Math.round(durationMs / spanCount));
          const error = outcome === "failure" && s === spanCount - 1;

          spanValues.push({
            projectId: projectRow.id,
            workspaceId: org.id,
            traceId,
            spanId: `${traceId}-s${s}`,
            parentSpanId: s === 0 ? null : `${traceId}-s0`,
            kind,
            name: isLlm
              ? `${spanModel ?? model.name} completion`
              : kind === "tool"
                ? pick(TOOLS)
                : "vector_search",
            startTime: new Date(start),
            endTime: new Date(start + spanDuration),
            status: error ? "error" : "ok",
            errorClass: error ? "RateLimitError" : null,
            provider: isLlm ? model.provider : null,
            model: spanModel,
            inputTokens: isLlm ? Math.round(1_100 + rand() * 6_000) : null,
            outputTokens: isLlm ? Math.round(90 + rand() * 900) : null,
            cacheReadTokens: isLlm && rand() < 0.32 ? Math.round(rand() * 4_000) : 0,
            costUsd: cost(costUsd / spanCount),
            costSource: "reported",
            resultTokens: kind === "tool" ? Math.round(200 + rand() * 6_400) : null,
            attributes: { demo: true },
          });
        }
      }
    }

    console.log(`  · inserting ${traceValues.length} traces / ${spanValues.length} spans`);

    for (let i = 0; i < traceValues.length; i += 400) {
      await db.insert(schema.traces).values(traceValues.slice(i, i + 400));
    }
    for (let i = 0; i < spanValues.length; i += 500) {
      await db.insert(schema.spans).values(spanValues.slice(i, i + 500));
    }

    const atlas = projectBySlug.get("atlas-support");
    const scribe = projectBySlug.get("scribe-research");
    const prism = projectBySlug.get("prism-qa");
    if (!atlas || !scribe || !prism) throw new Error("Demo projects were not created");
    const today = new Date();
    const hoursAgo = (h: number) => new Date(today.getTime() - h * 3_600_000);

    await db.insert(schema.findings).values([
      {
        workspaceId: org.id,
        projectId: atlas.id,
        detectorId: "D1_LOOP",
        fingerprint: "loop:refund_request:planner",
        title: "Refund agent repeats the same planner step until max turns",
        status: "open",
        occurrences30d: 19,
        affectedTaskTypes: ["refund_request"],
        wastedCost7dUsd: cost(11.28),
        estMonthlySavingsUsd: cost(47.32),
        cpstDeltaUsd: cost(0.0062),
        confidence: "high",
        impactMethod: "19 looped traces × 4.1 avg repeats × $0.011 per step",
        explanationMd:
          "The refund agent re-enters `plan_refund` after a failed policy lookup. Because the lookup returns an empty array instead of an error, the planner treats it as missing context and retries. Each loop burns roughly 2.4k input tokens and one extra tool call.",
        fixRecipe: {
          summary: "Return a typed `POLICY_NOT_FOUND` result and terminate after one retry.",
          steps: [
            "Make `lookup_policy` return a discriminated result instead of an empty array.",
            "Add `max_turns: 4` to the refund agent configuration.",
            "Short-circuit the planner when `POLICY_NOT_FOUND` is returned twice.",
          ],
        },
        firstSeenAt: hoursAgo(24 * 26),
        lastSeenAt: hoursAgo(1.4),
      },
      {
        workspaceId: org.id,
        projectId: atlas.id,
        detectorId: "D3_UNCACHED_PREFIX",
        fingerprint: "uncached:system-prompt:atlas",
        title: "2.3k-token system prompt re-sent uncached on every turn",
        status: "open",
        occurrences30d: 1_284,
        affectedTaskTypes: ["support_triage", "refund_request", "escalation_summary"],
        wastedCost7dUsd: cost(7.64),
        estMonthlySavingsUsd: cost(31.45),
        cpstDeltaUsd: cost(0.0038),
        confidence: "high",
        impactMethod: "1,284 turns × 2.3k prefix tokens at $0.60 / 1M input tokens",
        explanationMd:
          "The operator prompt and tool definitions are identical on every turn, but the request does not set a cache breakpoint, so the provider bills them as fresh input each time.",
        fixRecipe: {
          summary: "Mark the static prefix as cacheable.",
          steps: [
            'Add `cache_control: { type: "ephemeral" }` to the system block.',
            "Keep tools and system prompt before any dynamic message.",
            "Verify `cache_read_input_tokens` rises after deploy.",
          ],
        },
        firstSeenAt: hoursAgo(24 * 29),
        lastSeenAt: hoursAgo(0.2),
      },
      {
        workspaceId: org.id,
        projectId: scribe.id,
        detectorId: "D6_OVERSIZED_TOOL_RESULT",
        fingerprint: "oversized:fetch_page:html",
        title: "`fetch_page` returns 40 KB of raw HTML into context",
        status: "open",
        occurrences30d: 212,
        affectedTaskTypes: ["doc_summarize", "research_brief"],
        wastedCost7dUsd: cost(5.36),
        estMonthlySavingsUsd: cost(22.18),
        cpstDeltaUsd: cost(0.0041),
        confidence: "medium",
        impactMethod: "212 tool results × 9.8k redundant tokens at $2.50 / 1M",
        explanationMd:
          "Raw HTML is passed straight into the next completion. Roughly 94% of the bytes are markup, scripts and navigation, not article content.",
        fixRecipe: {
          summary: "Extract readable text before the tool result reaches the model.",
          steps: [
            "Run `readability` extraction inside `fetch_page`.",
            "Cap tool results at 6k tokens and append a truncation marker.",
            "Summarise anything longer with the small model first.",
          ],
        },
        firstSeenAt: hoursAgo(24 * 21),
        lastSeenAt: hoursAgo(3.5),
      },
      {
        workspaceId: org.id,
        projectId: atlas.id,
        detectorId: "D2_REDUNDANT_TOOL_CALL",
        fingerprint: "redundant:lookup_customer",
        title: "`lookup_customer` called twice with identical arguments",
        status: "accepted",
        occurrences30d: 96,
        affectedTaskTypes: ["support_triage"],
        wastedCost7dUsd: cost(4.02),
        estMonthlySavingsUsd: cost(18.92),
        cpstDeltaUsd: cost(0.0027),
        confidence: "high",
        impactMethod: "96 repeated calls × $0.0018 plus 1.1k cached context each",
        explanationMd:
          "The triage node and the drafting node each fetch the customer record. The tool is read-only, so the second call is always cacheable within a trace.",
        fixRecipe: {
          summary: "Memoize read-only tools per trace.",
          steps: [
            "Add a per-trace tool result cache for `lookup_customer`.",
            "Pass the customer record through graph state instead of refetching.",
          ],
        },
        firstSeenAt: hoursAgo(24 * 18),
        lastSeenAt: hoursAgo(5.1),
      },
      {
        workspaceId: org.id,
        projectId: prism.id,
        detectorId: "D8_RETRY_STORM",
        fingerprint: "retry:429:review",
        title: "Retry storm after 429s triples review cost",
        status: "open",
        occurrences30d: 41,
        affectedTaskTypes: ["code_review"],
        wastedCost7dUsd: cost(3.12),
        estMonthlySavingsUsd: cost(12.4),
        cpstDeltaUsd: cost(0.0034),
        confidence: "medium",
        impactMethod: "41 traces × 3.4 extra attempts × $0.019 per attempt",
        explanationMd:
          "Failed rate-limited calls are retried immediately with no jitter, so the batch of reviewers re-collides and burns three to five attempts before succeeding.",
        fixRecipe: {
          summary: "Add exponential backoff with jitter and a retry budget.",
          steps: [
            "Use `maxRetries: 3` with full jitter.",
            "Queue reviews per repository instead of bursting.",
          ],
        },
        firstSeenAt: hoursAgo(24 * 12),
        lastSeenAt: hoursAgo(7.8),
      },
      {
        workspaceId: org.id,
        projectId: prism.id,
        detectorId: "D1_LOOP",
        fingerprint: "loop:test_plan:retry",
        title: "Test planner loops when the repo has no test runner",
        status: "fixed",
        occurrences30d: 8,
        affectedTaskTypes: ["test_plan"],
        wastedCost7dUsd: cost(0),
        estMonthlySavingsUsd: cost(9.1),
        cpstDeltaUsd: cost(0.0021),
        confidence: "high",
        impactMethod: "Verified after the 1.8.0 release; loop no longer reproduces",
        explanationMd:
          "Repositories without a recognised test runner caused the planner to retry discovery forever. Detection now short-circuits on `NO_TEST_RUNNER`.",
        firstSeenAt: hoursAgo(24 * 28),
        lastSeenAt: hoursAgo(24 * 9),
        fixedAt: hoursAgo(24 * 6),
        verifiedAt: hoursAgo(24 * 4),
        verifiedSavingsUsd: cost(9.1),
      },
    ]);

    console.log("✓ Demo workspace ready");
    console.log(`  Workspace: ${org.name} (${org.id})`);
    console.log(`  Projects:  ${PROJECTS.map((p) => p.name).join(", ")}`);
    console.log(`  Traces:    ${traceValues.length}`);
    console.log("\n✨ Seed complete!");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("❌ Demo seed failed:", error);
  process.exit(1);
});
