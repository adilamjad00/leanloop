import { and, count, desc, eq, gte, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb, schema } from "./client";

export interface RepositoryContext {
  workspaceId: string;
}

export async function findActiveApiKey(keyHash: string) {
  const [key] = await getDb()
    .select({
      workspaceId: schema.apiKeys.workspaceId,
      projectId: schema.apiKeys.projectId,
      scopes: schema.apiKeys.scopes,
      project: {
        payloadMode: schema.projects.payloadMode,
        redactionRules: schema.projects.redactionRules,
      },
    })
    .from(schema.apiKeys)
    .innerJoin(
      schema.projects,
      and(
        eq(schema.apiKeys.projectId, schema.projects.id),
        eq(schema.apiKeys.workspaceId, schema.projects.workspaceId),
      ),
    )
    .where(and(eq(schema.apiKeys.keyHash, keyHash), isNull(schema.apiKeys.revokedAt)))
    .limit(1);
  return key;
}

export async function findWorkspaceSession(tokenHash: string) {
  const db = getDb();
  const [session] = await db
    .select({
      id: schema.sessions.id,
      userId: schema.sessions.userId,
      email: schema.users.email,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.token, tokenHash), gte(schema.sessions.expiresAt, new Date())))
    .limit(1);
  if (!session) return null;
  const [workspaceId] = session.id.split(":");
  if (!workspaceId || !session.id.includes(":")) return null;
  const [membership] = await db
    .select({ role: schema.members.role })
    .from(schema.members)
    .where(
      and(
        eq(schema.members.userId, session.userId),
        eq(schema.members.organizationId, workspaceId),
      ),
    )
    .limit(1);
  return membership
    ? { workspaceId, userId: session.userId, email: session.email, role: membership.role }
    : null;
}

/** Resolves a workspace from a Polar customer id. Used by the signature-verified webhook only. */
export async function findWorkspaceIdByPolarCustomerId(polarCustomerId: string) {
  const [row] = await getDb()
    .select({ workspaceId: schema.workspaces.id })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.polarCustomerId, polarCustomerId))
    .limit(1);
  return row?.workspaceId ?? null;
}

/** Resolves a workspace from a Polar subscription id. Used by the signature-verified webhook only. */
export async function findWorkspaceIdByPolarSubscriptionId(polarSubscriptionId: string) {
  const [row] = await getDb()
    .select({ workspaceId: schema.billingSubscriptions.workspaceId })
    .from(schema.billingSubscriptions)
    .where(eq(schema.billingSubscriptions.polarSubscriptionId, polarSubscriptionId))
    .limit(1);
  return row?.workspaceId ?? null;
}

export function createRepos(ctx: RepositoryContext) {
  const db = getDb();
  const { workspaceId } = ctx;
  const ownsProject = async (projectId: string) =>
    Boolean(
      await db.query.projects.findFirst({
        columns: { id: true },
        where: and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, workspaceId)),
      }),
    );
  const requireProject = async (projectId: string) => {
    if (!(await ownsProject(projectId))) throw new Error("Project not found");
  };

  return {
    // Projects
    async listProjects() {
      return db.query.projects.findMany({
        where: eq(schema.projects.workspaceId, workspaceId),
      });
    },

    async getProject(projectId: string) {
      return db.query.projects.findFirst({
        where: and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, workspaceId)),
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

    async updateProject(projectId: string, data: Partial<typeof schema.projects.$inferInsert>) {
      const { id: _id, workspaceId: _workspaceId, ...changes } = data;
      const [project] = await db
        .update(schema.projects)
        .set(changes)
        .where(and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, workspaceId)))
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
      if (data.projectId) await requireProject(data.projectId);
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
        .where(and(eq(schema.apiKeys.id, apiKeyId), eq(schema.apiKeys.workspaceId, workspaceId)))
        .returning();

      return apiKey;
    },

    // Traces
    async createTrace(data: typeof schema.traces.$inferInsert) {
      await requireProject(data.projectId);
      const [trace] = await db
        .insert(schema.traces)
        .values({
          ...data,
          workspaceId,
        })
        .returning();

      return trace;
    },

    async updateTrace(
      traceId: string,
      projectId: string,
      data: Partial<typeof schema.traces.$inferInsert>,
    ) {
      const {
        id: _id,
        workspaceId: _workspaceId,
        projectId: _projectId,
        traceId: _traceId,
        ...changes
      } = data;
      const [trace] = await db
        .update(schema.traces)
        .set(changes)
        .where(
          and(
            eq(schema.traces.traceId, traceId),
            eq(schema.traces.projectId, projectId),
            eq(schema.traces.workspaceId, workspaceId),
          ),
        )
        .returning();
      return trace ?? null;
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

    async ingestTraceBatch(
      projectId: string,
      traceId: string,
      spans: (typeof schema.spans.$inferInsert)[],
    ) {
      return db.transaction(async (tx) => {
        const [project] = await tx
          .select({ id: schema.projects.id })
          .from(schema.projects)
          .where(
            and(eq(schema.projects.workspaceId, workspaceId), eq(schema.projects.id, projectId)),
          )
          .for("key share");
        if (!project) throw new Error("Project not found");
        const traceFilter = and(
          eq(schema.traces.workspaceId, workspaceId),
          eq(schema.traces.projectId, projectId),
          eq(schema.traces.traceId, traceId),
        );
        await tx
          .insert(schema.traces)
          .values({ workspaceId, projectId, traceId })
          .onConflictDoNothing();
        const [trace] = await tx.select().from(schema.traces).where(traceFilter).for("update");
        if (!trace) throw new Error("Trace workspace mismatch");

        const existing = await tx
          .select({
            spanId: schema.spans.spanId,
            costUsd: schema.spans.costUsd,
            startTime: schema.spans.startTime,
            endTime: schema.spans.endTime,
          })
          .from(schema.spans)
          .where(
            and(
              eq(schema.spans.workspaceId, workspaceId),
              eq(schema.spans.projectId, projectId),
              eq(schema.spans.traceId, traceId),
            ),
          );
        const seen = new Set(existing.map((span) => span.spanId));
        const added = spans.filter((span) => {
          if (seen.has(span.spanId)) return false;
          seen.add(span.spanId);
          return true;
        });
        if (added.length) {
          await tx.insert(schema.spans).values(
            added.map((span) => ({
              ...span,
              workspaceId,
              projectId,
              traceId,
            })),
          );
        }
        const all = [...existing, ...added];
        const firstSeen = all.reduce(
          (earliest, span) => Math.min(earliest, span.startTime.getTime()),
          Number.POSITIVE_INFINITY,
        );
        const lastSeen = all.reduce(
          (latest, span) => Math.max(latest, span.endTime.getTime()),
          Number.NEGATIVE_INFINITY,
        );
        await tx
          .update(schema.traces)
          .set({
            firstSeenAt: new Date(firstSeen),
            lastSeenAt: new Date(lastSeen),
            durationMs: lastSeen - firstSeen,
            spanCount: all.length,
            totalCostUsd: all
              .reduce((total, span) => total + Number(span.costUsd ?? 0), 0)
              .toFixed(6),
          })
          .where(traceFilter);
        return added.length;
      });
    },

    // Spans
    async createSpans(data: (typeof schema.spans.$inferInsert)[]) {
      if (data.length === 0) return [];

      for (const projectId of new Set(data.map((span) => span.projectId)))
        await requireProject(projectId);
      return db
        .insert(schema.spans)
        .values(data.map((span) => ({ ...span, workspaceId })))
        .returning();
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

    async analyzeTrace(
      projectId: string,
      traceId: string,
      detect: (
        spans: (typeof schema.spans.$inferSelect)[],
        trace: typeof schema.traces.$inferSelect,
        project: typeof schema.projects.$inferSelect,
      ) => {
        hits: (typeof schema.detectorHits.$inferInsert)[];
        traceUpdate: Partial<typeof schema.traces.$inferInsert>;
      },
      summarize: (
        hits: (typeof schema.detectorHits.$inferSelect)[],
        successfulTasks: number,
      ) => (typeof schema.findings.$inferInsert)[],
    ) {
      return db.transaction(async (tx) => {
        const [project] = await tx
          .select()
          .from(schema.projects)
          .where(
            and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, workspaceId)),
          )
          .for("no key update");
        if (!project) throw new Error("Project not found");

        const traceFilter = and(
          eq(schema.traces.projectId, projectId),
          eq(schema.traces.workspaceId, workspaceId),
          eq(schema.traces.traceId, traceId),
        );
        const [trace] = await tx.select().from(schema.traces).where(traceFilter).for("update");
        if (!trace) throw new Error("Trace not found");
        const spans = await tx
          .select()
          .from(schema.spans)
          .where(
            and(
              eq(schema.spans.projectId, projectId),
              eq(schema.spans.workspaceId, workspaceId),
              eq(schema.spans.traceId, traceId),
            ),
          );
        const { hits, traceUpdate } = detect(spans, trace, project);
        await tx.update(schema.traces).set(traceUpdate).where(traceFilter);

        const previous = await tx
          .delete(schema.detectorHits)
          .where(
            and(
              eq(schema.detectorHits.projectId, projectId),
              eq(schema.detectorHits.traceId, traceId),
            ),
          )
          .returning();
        if (hits.length) await tx.insert(schema.detectorHits).values(hits);
        const groups = [
          ...new Map(
            [...previous, ...hits].map((hit) => [
              JSON.stringify([hit.detectorId, hit.fingerprint]),
              hit,
            ]),
          ).values(),
        ];
        if (!groups.length) return 0;

        const cutoff = new Date(Date.now() - 30 * 86400000);
        const recent = await tx
          .select()
          .from(schema.detectorHits)
          .where(
            and(
              eq(schema.detectorHits.projectId, projectId),
              gte(schema.detectorHits.createdAt, cutoff),
              or(
                ...groups.map((hit) =>
                  and(
                    eq(schema.detectorHits.detectorId, hit.detectorId),
                    eq(schema.detectorHits.fingerprint, hit.fingerprint),
                  ),
                ),
              ),
            ),
          );
        const [successful] = await tx
          .select({ total: count() })
          .from(schema.traces)
          .where(
            and(
              eq(schema.traces.projectId, projectId),
              eq(schema.traces.workspaceId, workspaceId),
              eq(schema.traces.outcome, "success"),
              gte(schema.traces.firstSeenAt, cutoff),
            ),
          );
        const summaries = summarize(recent, successful?.total ?? 0);
        for (const finding of summaries) {
          const { status, firstSeenAt, ...metrics } = finding;
          await tx
            .insert(schema.findings)
            .values(finding)
            .onConflictDoUpdate({
              target: [
                schema.findings.projectId,
                schema.findings.detectorId,
                schema.findings.fingerprint,
              ],
              set: metrics,
            });
        }
        for (const group of groups) {
          if (
            summaries.some(
              (finding) =>
                finding.detectorId === group.detectorId &&
                finding.fingerprint === group.fingerprint,
            )
          )
            continue;
          await tx
            .update(schema.findings)
            .set({
              occurrences30d: 0,
              wastedCost7dUsd: "0",
              estMonthlySavingsUsd: "0",
              cpstDeltaUsd: "0",
              sampleTraceIds: [],
            })
            .where(
              and(
                eq(schema.findings.workspaceId, workspaceId),
                eq(schema.findings.projectId, projectId),
                eq(schema.findings.detectorId, group.detectorId),
                eq(schema.findings.fingerprint, group.fingerprint),
              ),
            );
        }
        return summaries.length;
      });
    },

    // Detector Hits
    async createDetectorHit(data: typeof schema.detectorHits.$inferInsert) {
      await requireProject(data.projectId);
      const [hit] = await db.insert(schema.detectorHits).values(data).returning();

      return hit;
    },

    async listDetectorHits(projectId: string, detectorId?: string, limit = 100) {
      if (!(await ownsProject(projectId))) return [];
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
      await requireProject(data.projectId);
      const [finding] = await db
        .insert(schema.findings)
        .values({
          ...data,
          workspaceId,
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
      const { id: _id, workspaceId: _workspaceId, projectId: _projectId, ...changes } = data;
      const [finding] = await db
        .update(schema.findings)
        .set(changes)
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
      await requireProject(projectId);
      const {
        projectId: _projectId,
        day: _day,
        taskType: _taskType,
        model: _model,
        ...changes
      } = data;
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
          .set(changes)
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
      if (data.projectId) await requireProject(data.projectId);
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
      await requireProject(data.projectId);
      const [event] = await db.insert(schema.outcomeEvents).values(data).returning();

      return event;
    },

    async applyOutcomeEvent(
      projectId: string,
      data: Pick<
        typeof schema.outcomeEvents.$inferInsert,
        "traceId" | "externalTaskId" | "outcome" | "score" | "reason"
      >,
    ) {
      if (!data.traceId && !data.externalTaskId) throw new Error("Outcome target is required");
      return db.transaction(async (tx) => {
        const [project] = await tx
          .select({ id: schema.projects.id })
          .from(schema.projects)
          .where(
            and(eq(schema.projects.id, projectId), eq(schema.projects.workspaceId, workspaceId)),
          )
          .for("no key update");
        if (!project) return null;

        const traces = await tx
          .update(schema.traces)
          .set({ outcome: data.outcome, outcomeSource: "event", outcomeScore: data.score ?? null })
          .where(
            and(
              eq(schema.traces.projectId, projectId),
              eq(schema.traces.workspaceId, workspaceId),
              data.traceId ? eq(schema.traces.traceId, data.traceId) : undefined,
              data.externalTaskId
                ? eq(schema.traces.externalTaskId, data.externalTaskId)
                : undefined,
            ),
          )
          .returning({ firstSeenAt: schema.traces.firstSeenAt });
        if (!traces.length) return null;

        const [event] = await tx
          .insert(schema.outcomeEvents)
          .values({ ...data, projectId, appliedAt: new Date() })
          .returning({ id: schema.outcomeEvents.id });
        for (const day of new Set(
          traces.map((trace) => trace.firstSeenAt.toISOString().slice(0, 10)),
        )) {
          await tx.execute(sql`
            insert into cpst_daily (
              project_id, day, task_type, model, traces, successes, failures, unknown,
              total_cost_usd, success_cost_usd, cpst_usd, dirty
            )
            select project_id, ${day}::date, coalesce(task_type, ''), coalesce(models[1], ''),
              count(*), count(*) filter (where outcome = 'success'),
              count(*) filter (where outcome = 'failure'),
              count(*) filter (where outcome is null or outcome not in ('success', 'failure')),
              sum(total_cost_usd), coalesce(sum(total_cost_usd) filter (where outcome = 'success'), 0),
              avg(total_cost_usd) filter (where outcome = 'success'), 0
            from trace
            where project_id = ${projectId} and workspace_id = ${workspaceId}
              and first_seen_at >= ${day}::date and first_seen_at < ${day}::date + 1
            group by project_id, coalesce(task_type, ''), coalesce(models[1], '')
            on conflict (project_id, day, task_type, model) do update set
              traces = excluded.traces, successes = excluded.successes,
              failures = excluded.failures, unknown = excluded.unknown,
              total_cost_usd = excluded.total_cost_usd, success_cost_usd = excluded.success_cost_usd,
              cpst_usd = excluded.cpst_usd, dirty = 0
          `);
        }
        return { eventId: event?.id, traceCount: traces.length };
      });
    },

    async listOutcomeRules(projectId: string) {
      await requireProject(projectId);
      return db.query.outcomeRules.findMany({
        where: eq(schema.outcomeRules.projectId, projectId),
        orderBy: [desc(schema.outcomeRules.createdAt), desc(schema.outcomeRules.id)],
      });
    },

    async createOutcomeRule(data: typeof schema.outcomeRules.$inferInsert) {
      await requireProject(data.projectId);
      const [rule] = await db.insert(schema.outcomeRules).values(data).returning();
      return rule;
    },

    async updateOutcomeRule(
      projectId: string,
      ruleId: string,
      data: Pick<typeof schema.outcomeRules.$inferInsert, "taskType" | "rule" | "outcomeOnMatch">,
    ) {
      await requireProject(projectId);
      const [rule] = await db
        .update(schema.outcomeRules)
        .set({ ...data, taskType: data.taskType ?? null, updatedAt: new Date() })
        .where(
          and(eq(schema.outcomeRules.projectId, projectId), eq(schema.outcomeRules.id, ruleId)),
        )
        .returning();
      return rule;
    },

    async deleteOutcomeRule(projectId: string, ruleId: string) {
      await requireProject(projectId);
      const [rule] = await db
        .delete(schema.outcomeRules)
        .where(
          and(eq(schema.outcomeRules.projectId, projectId), eq(schema.outcomeRules.id, ruleId)),
        )
        .returning({ id: schema.outcomeRules.id });
      return rule;
    },

    // Replay Experiments
    async createReplayExperiment(
      data: Omit<typeof schema.replayExperiments.$inferInsert, "workspaceId">,
    ) {
      await requireProject(data.projectId);
      if (data.findingId) {
        const finding = await db.query.findings.findFirst({
          where: and(
            eq(schema.findings.id, data.findingId),
            eq(schema.findings.workspaceId, workspaceId),
            eq(schema.findings.projectId, data.projectId),
          ),
        });
        if (!finding) throw new Error("Finding not found");
      }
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

    async updateReplayStatus(experimentId: string, projectId: string, from: string, to: string) {
      const [experiment] = await db
        .update(schema.replayExperiments)
        .set({
          status: to,
          ...(to === "running" ? { startedAt: new Date() } : { completedAt: new Date() }),
        })
        .where(
          and(
            eq(schema.replayExperiments.id, experimentId),
            eq(schema.replayExperiments.workspaceId, workspaceId),
            eq(schema.replayExperiments.projectId, projectId),
            eq(schema.replayExperiments.status, from),
          ),
        )
        .returning();
      return experiment;
    },

    async finishReplay(
      experimentId: string,
      projectId: string,
      result: Pick<
        typeof schema.replayExperiments.$inferInsert,
        | "verdict"
        | "originalCostUsd"
        | "candidateCostUsd"
        | "win"
        | "tie"
        | "loss"
        | "deterministicFail"
        | "latencyDeltaMsP50"
      >,
      pair: Omit<typeof schema.replayPairs.$inferInsert, "experimentId">,
    ) {
      return db.transaction(async (tx) => {
        const [experiment] = await tx
          .update(schema.replayExperiments)
          .set({
            ...result,
            status: "completed",
            completedAt: new Date(),
          })
          .where(
            and(
              eq(schema.replayExperiments.id, experimentId),
              eq(schema.replayExperiments.workspaceId, workspaceId),
              eq(schema.replayExperiments.projectId, projectId),
              eq(schema.replayExperiments.status, "running"),
            ),
          )
          .returning({ id: schema.replayExperiments.id });
        if (!experiment) return false;
        await tx.insert(schema.replayPairs).values({ ...pair, experimentId });
        return true;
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

    // Billing
    async getWorkspace() {
      return db.query.workspaces.findFirst({
        where: eq(schema.workspaces.id, workspaceId),
      });
    },

    async updateWorkspaceBilling(data: {
      plan?: string;
      spanQuotaMonthly?: number;
      polarCustomerId?: string | null;
    }) {
      const [updated] = await db
        .update(schema.workspaces)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.workspaces.id, workspaceId))
        .returning();
      return updated ?? null;
    },

    /** Counts subscriptions on a plan across all workspaces. Used to cap early-adopter seats. */
    async countBillingSubscriptionsByPlan(planId: string) {
      const [row] = await db
        .select({ total: count() })
        .from(schema.billingSubscriptions)
        .where(
          and(
            eq(schema.billingSubscriptions.planId, planId),
            inArray(schema.billingSubscriptions.status, ["active", "trialing", "past_due"]),
          ),
        );
      return Number(row?.total ?? 0);
    },

    async getBillingSubscription() {
      return db.query.billingSubscriptions.findFirst({
        where: eq(schema.billingSubscriptions.workspaceId, workspaceId),
        orderBy: (s) => [desc(s.createdAt)],
      });
    },

    async upsertBillingSubscription(
      data: Omit<typeof schema.billingSubscriptions.$inferInsert, "id" | "workspaceId">,
    ) {
      const existing = await db.query.billingSubscriptions.findFirst({
        columns: { id: true },
        where: eq(schema.billingSubscriptions.workspaceId, workspaceId),
      });
      if (existing) {
        const [updated] = await db
          .update(schema.billingSubscriptions)
          .set({ ...data, updatedAt: new Date() })
          .where(
            and(
              eq(schema.billingSubscriptions.id, existing.id),
              eq(schema.billingSubscriptions.workspaceId, workspaceId),
            ),
          )
          .returning();
        return updated ?? null;
      }
      const [created] = await db
        .insert(schema.billingSubscriptions)
        .values({ ...data, workspaceId })
        .returning();
      return created ?? null;
    },

    async getBillingUsage(month: string) {
      const [row] = await db
        .select({
          spans: sql<number>`coalesce(sum(${schema.billingUsage.spansIngested}), 0)::int`,
        })
        .from(schema.billingUsage)
        .where(
          and(
            eq(schema.billingUsage.workspaceId, workspaceId),
            eq(schema.billingUsage.month, month),
          ),
        );
      return Number(row?.spans ?? 0);
    },

    async incrementBillingUsage(month: string, spanCount: number) {
      const [updated] = await db
        .update(schema.billingUsage)
        .set({ spansIngested: sql`${schema.billingUsage.spansIngested} + ${spanCount}` })
        .where(
          and(
            eq(schema.billingUsage.workspaceId, workspaceId),
            eq(schema.billingUsage.month, month),
          ),
        )
        .returning({ id: schema.billingUsage.id });
      if (updated) return;
      await db.insert(schema.billingUsage).values({ workspaceId, month, spansIngested: spanCount });
    },

    async listBillingInvoices(limit = 12) {
      return db.query.billingInvoices.findMany({
        where: eq(schema.billingInvoices.workspaceId, workspaceId),
        orderBy: (i) => [desc(i.createdAt)],
        limit,
      });
    },

    async upsertBillingInvoice(
      data: Omit<typeof schema.billingInvoices.$inferInsert, "id" | "workspaceId">,
    ) {
      const [invoice] = await db
        .insert(schema.billingInvoices)
        .values({ ...data, workspaceId })
        .onConflictDoUpdate({
          target: schema.billingInvoices.polarOrderId,
          set: {
            amountUsd: data.amountUsd,
            status: data.status,
            paidAt: data.paidAt ?? null,
            dueDateAt: data.dueDateAt ?? null,
            pdfUrl: data.pdfUrl ?? null,
            metadata: data.metadata ?? null,
          },
        })
        .returning();
      return invoice ?? null;
    },

    async upsertBillingPlan(plan: {
      id: string;
      name: string;
      description?: string | null;
      priceUsd: string;
      billingPeriod: string;
      spansIncluded: number;
      costPerExtraSpan?: string | null;
      maxTeamMembers?: number | null;
      features: unknown;
      polarProductId: string;
      polarMeterId?: string | null;
    }) {
      const [row] = await db
        .insert(schema.billingPlans)
        .values({
          id: plan.id,
          name: plan.name,
          description: plan.description ?? null,
          priceUsd: plan.priceUsd,
          billingPeriod: plan.billingPeriod,
          spansIncluded: plan.spansIncluded,
          costPerExtraSpan: plan.costPerExtraSpan ?? null,
          maxTeamMembers: plan.maxTeamMembers ?? null,
          features: plan.features,
          polarProductId: plan.polarProductId,
          polarMeterId: plan.polarMeterId ?? null,
          active: "true",
        })
        .onConflictDoUpdate({
          target: schema.billingPlans.id,
          set: {
            name: plan.name,
            description: plan.description ?? null,
            priceUsd: plan.priceUsd,
            billingPeriod: plan.billingPeriod,
            spansIncluded: plan.spansIncluded,
            costPerExtraSpan: plan.costPerExtraSpan ?? null,
            maxTeamMembers: plan.maxTeamMembers ?? null,
            features: plan.features,
            polarProductId: plan.polarProductId,
            polarMeterId: plan.polarMeterId ?? null,
            active: "true",
          },
        })
        .returning();
      return row ?? null;
    },
  };
}

export type Repositories = ReturnType<typeof createRepos>;
