import { and, eq } from "drizzle-orm";
import { getDb, schema } from "./client";

export interface RepositoryContext {
  workspaceId: string;
}

export function createRepos(ctx: RepositoryContext) {
  const db = getDb();
  const { workspaceId } = ctx;

  return {
    // Projects
    async listProjects() {
      return db.query.projects.findMany({
        where: eq(schema.projects.workspaceId, workspaceId),
      });
    },

    async getProject(projectId: string) {
      return db.query.projects.findFirst({
        where: and(
          eq(schema.projects.id, projectId),
          eq(schema.projects.workspaceId, workspaceId),
        ),
      });
    },

    async createProject(data: {
      name: string;
      slug: string;
      payloadMode?: string;
      idleWindowSec?: number;
    }) {
      const [project] = await db
        .insert(schema.projects)
        .values({
          workspaceId,
          name: data.name,
          slug: data.slug,
          payloadMode: data.payloadMode,
          idleWindowSec: data.idleWindowSec,
        })
        .returning();

      return project;
    },

    async updateProject(
      projectId: string,
      data: Partial<typeof schema.projects.$inferInsert>,
    ) {
      const [project] = await db
        .update(schema.projects)
        .set(data)
        .where(
          and(
            eq(schema.projects.id, projectId),
            eq(schema.projects.workspaceId, workspaceId),
          ),
        )
        .returning();

      return project;
    },

    // API Keys
    async listApiKeys() {
      return db.query.apiKeys.findMany({
        where: eq(schema.apiKeys.workspaceId, workspaceId),
        columns: {
          keyHash: false, // never return the hash
        },
      });
    },

    async getApiKeyByHash(keyHash: string) {
      return db.query.apiKeys.findFirst({
        where: and(
          eq(schema.apiKeys.workspaceId, workspaceId),
          eq(schema.apiKeys.keyHash, keyHash),
        ),
      });
    },

    async createApiKey(data: {
      projectId?: string;
      name: string;
      prefix: string;
      keyHash: string;
      scopes: string[];
    }) {
      const [apiKey] = await db
        .insert(schema.apiKeys)
        .values({
          workspaceId,
          projectId: data.projectId,
          name: data.name,
          prefix: data.prefix,
          keyHash: data.keyHash,
          scopes: data.scopes,
        })
        .returning();

      return apiKey;
    },

    async revokeApiKey(apiKeyId: string) {
      const [apiKey] = await db
        .update(schema.apiKeys)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(schema.apiKeys.id, apiKeyId),
            eq(schema.apiKeys.workspaceId, workspaceId),
          ),
        )
        .returning();

      return apiKey;
    },

    // Traces
    async createTrace(data: typeof schema.traces.$inferInsert) {
      const [trace] = await db
        .insert(schema.traces)
        .values({
          workspaceId,
          ...data,
        })
        .returning();

      return trace;
    },

    async getTrace(traceId: string, projectId: string) {
      return db.query.traces.findFirst({
        where: and(
          eq(schema.traces.traceId, traceId),
          eq(schema.traces.projectId, projectId),
          eq(schema.traces.workspaceId, workspaceId),
        ),
      });
    },

    async listTraces(projectId: string, limit = 50, offset = 0) {
      return db.query.traces.findMany({
        where: and(
          eq(schema.traces.projectId, projectId),
          eq(schema.traces.workspaceId, workspaceId),
        ),
        limit,
        offset,
        orderBy: (t) => t.firstSeenAt,
      });
    },

    // Spans
    async createSpans(data: (typeof schema.spans.$inferInsert)[]) {
      if (data.length === 0) return [];

      return db.insert(schema.spans).values(data).returning();
    },

    async getSpans(traceId: string, projectId: string) {
      return db.query.spans.findMany({
        where: and(
          eq(schema.spans.traceId, traceId),
          eq(schema.spans.projectId, projectId),
          eq(schema.spans.workspaceId, workspaceId),
        ),
      });
    },

    // Detector Hits
    async createDetectorHit(data: typeof schema.detectorHits.$inferInsert) {
      const [hit] = await db
        .insert(schema.detectorHits)
        .values(data)
        .returning();

      return hit;
    },

    async listDetectorHits(projectId: string, detectorId?: string, limit = 100) {
      const whereCondition = detectorId
        ? and(
            eq(schema.detectorHits.projectId, projectId),
            eq(schema.detectorHits.detectorId, detectorId),
          )
        : eq(schema.detectorHits.projectId, projectId);

      return db.query.detectorHits.findMany({
        where: whereCondition,
        limit,
        orderBy: (h) => h.createdAt,
      });
    },

    // Findings
    async createFinding(data: typeof schema.findings.$inferInsert) {
      const [finding] = await db
        .insert(schema.findings)
        .values({
          workspaceId,
          ...data,
        })
        .returning();

      return finding;
    },

    async getFinding(findingId: string, projectId: string) {
      return db.query.findings.findFirst({
        where: and(
          eq(schema.findings.id, findingId),
          eq(schema.findings.projectId, projectId),
          eq(schema.findings.workspaceId, workspaceId),
        ),
      });
    },

    async listFindings(projectId: string, status?: string) {
      const whereCondition = status
        ? and(
            eq(schema.findings.projectId, projectId),
            eq(schema.findings.workspaceId, workspaceId),
            eq(schema.findings.status, status),
          )
        : and(
            eq(schema.findings.projectId, projectId),
            eq(schema.findings.workspaceId, workspaceId),
          );

      return db.query.findings.findMany({
        where: whereCondition,
        orderBy: (f) => f.estMonthlySavingsUsd,
      });
    },

    async updateFinding(
      findingId: string,
      projectId: string,
      data: Partial<typeof schema.findings.$inferInsert>,
    ) {
      const [finding] = await db
        .update(schema.findings)
        .set(data)
        .where(
          and(
            eq(schema.findings.id, findingId),
            eq(schema.findings.projectId, projectId),
            eq(schema.findings.workspaceId, workspaceId),
          ),
        )
        .returning();

      return finding;
    },

    // CPST Daily
    async upsertCpstDaily(
      projectId: string,
      day: Date,
      taskType: string,
      model: string,
      data: Partial<typeof schema.cpstDaily.$inferInsert>,
    ) {
      const dateStr = day.toISOString().split("T")[0] ?? "";

      // Try update first
      const existing = await db.query.cpstDaily.findFirst({
        where: and(
          eq(schema.cpstDaily.projectId, projectId),
          eq(schema.cpstDaily.day, dateStr),
          eq(schema.cpstDaily.taskType, taskType),
          eq(schema.cpstDaily.model, model),
        ),
      });

      if (existing) {
        const [updated] = await db
          .update(schema.cpstDaily)
          .set(data)
          .where(
            and(
              eq(schema.cpstDaily.projectId, projectId),
              eq(schema.cpstDaily.day, dateStr),
              eq(schema.cpstDaily.taskType, taskType),
              eq(schema.cpstDaily.model, model),
            ),
          )
          .returning();

        return updated ?? null;
      }

      const [created] = await db
        .insert(schema.cpstDaily)
        .values({
          projectId,
          day: dateStr,
          taskType,
          model,
          traces: data.traces ?? 0,
          successes: data.successes ?? 0,
          failures: data.failures ?? 0,
          unknown: data.unknown ?? 0,
          totalCostUsd: data.totalCostUsd ?? "0",
          successCostUsd: data.successCostUsd ?? "0",
          cpstUsd: data.cpstUsd,
          dirty: data.dirty ?? 0,
        })
        .returning();

      return created ?? null;
    },

    // Provider Credentials
    async createProviderCredential(
      data: Omit<typeof schema.providerCredentials.$inferInsert, "workspaceId">,
    ) {
      const [credential] = await db
        .insert(schema.providerCredentials)
        .values({
          workspaceId,
          projectId: data.projectId,
          provider: data.provider,
          ciphertext: data.ciphertext,
          dekEncrypted: data.dekEncrypted,
          last4: data.last4,
          createdBy: data.createdBy,
        })
        .returning();

      return credential;
    },

    // Outcome Events
    async createOutcomeEvent(data: typeof schema.outcomeEvents.$inferInsert) {
      const [event] = await db
        .insert(schema.outcomeEvents)
        .values(data)
        .returning();

      return event;
    },

    // Replay Experiments
    async createReplayExperiment(
      data: Omit<typeof schema.replayExperiments.$inferInsert, "workspaceId">,
    ) {
      const [experiment] = await db
        .insert(schema.replayExperiments)
        .values({
          workspaceId,
          projectId: data.projectId,
          findingId: data.findingId,
          fixRecipe: data.fixRecipe,
          sampleSize: data.sampleSize,
          judgeModel: data.judgeModel,
          nonInferiorityMargin: data.nonInferiorityMargin,
          budgetUsd: data.budgetUsd,
          status: data.status,
          verdict: data.verdict,
          originalCostUsd: data.originalCostUsd,
          candidateCostUsd: data.candidateCostUsd,
          judgeCostUsd: data.judgeCostUsd,
          win: data.win,
          tie: data.tie,
          loss: data.loss,
          deterministicFail: data.deterministicFail,
          latencyDeltaMsP50: data.latencyDeltaMsP50,
          createdBy: data.createdBy,
          startedAt: data.startedAt,
          completedAt: data.completedAt,
        })
        .returning();

      return experiment;
    },

    async getReplayExperiment(experimentId: string, projectId: string) {
      return db.query.replayExperiments.findFirst({
        where: and(
          eq(schema.replayExperiments.id, experimentId),
          eq(schema.replayExperiments.projectId, projectId),
          eq(schema.replayExperiments.workspaceId, workspaceId),
        ),
      });
    },

    async listReplayExperiments(projectId: string) {
      return db.query.replayExperiments.findMany({
        where: and(
          eq(schema.replayExperiments.projectId, projectId),
          eq(schema.replayExperiments.workspaceId, workspaceId),
        ),
        orderBy: (e) => e.createdAt,
      });
    },
  };
}

export type Repositories = ReturnType<typeof createRepos>;
