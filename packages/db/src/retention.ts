import { and, eq, inArray, like, lt, sql } from "drizzle-orm";
import { getDb, schema } from "./client";

export async function listRetentionProjects() {
  return getDb()
    .select({
      workspaceId: schema.projects.workspaceId,
      projectId: schema.projects.id,
    })
    .from(schema.projects);
}

export async function expireProjectTraces(
  workspaceId: string,
  projectId: string,
  cutoff: Date,
  deletePayloads: (keys: string[]) => Promise<void>,
) {
  return getDb().transaction(async (tx) => {
    const ownsProject = and(
      eq(schema.projects.id, projectId),
      eq(schema.projects.workspaceId, workspaceId),
    );
    const [project] = await tx
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(ownsProject)
      .for("no key update");
    if (!project) return 0;

    const expired = await tx
      .select({ id: schema.traces.traceId })
      .from(schema.traces)
      .where(
        and(
          eq(schema.traces.workspaceId, workspaceId),
          eq(schema.traces.projectId, projectId),
          lt(schema.traces.lastSeenAt, cutoff),
        ),
      )
      .orderBy(schema.traces.lastSeenAt, schema.traces.traceId)
      .limit(100)
      .for("update");
    const ids = expired.map((row) => row.id);
    if (!ids.length) return 0;
    const spanFilter = and(
      eq(schema.spans.workspaceId, workspaceId),
      eq(schema.spans.projectId, projectId),
      inArray(schema.spans.traceId, ids),
    );
    const refs = await tx
      .selectDistinct({ key: schema.spans.payloadRef })
      .from(schema.spans)
      .where(spanFilter);
    const keys = refs.flatMap(({ key }) => (key ? [key] : []));
    const unrelated = keys.find((key) => !key.startsWith(`payloads/${projectId}/`));
    if (unrelated) throw new Error("Refusing to purge a payload outside the requested project");
    if (keys.length) await deletePayloads(keys);

    await tx.delete(schema.spans).where(spanFilter);
    await tx
      .delete(schema.detectorHits)
      .where(
        and(
          eq(schema.detectorHits.projectId, projectId),
          inArray(schema.detectorHits.traceId, ids),
        ),
      );
    await tx
      .delete(schema.outcomeEvents)
      .where(
        and(
          eq(schema.outcomeEvents.projectId, projectId),
          inArray(schema.outcomeEvents.traceId, ids),
        ),
      );
    const ownExperiments = tx
      .select({ id: schema.replayExperiments.id })
      .from(schema.replayExperiments)
      .where(
        and(
          eq(schema.replayExperiments.workspaceId, workspaceId),
          eq(schema.replayExperiments.projectId, projectId),
        ),
      );
    await tx
      .delete(schema.replayPairs)
      .where(
        and(
          inArray(schema.replayPairs.experimentId, ownExperiments),
          inArray(schema.replayPairs.traceId, ids),
        ),
      );
    const matchingFindings = await tx
      .select({ id: schema.findings.id, traceIds: schema.findings.sampleTraceIds })
      .from(schema.findings)
      .where(
        and(
          eq(schema.findings.workspaceId, workspaceId),
          eq(schema.findings.projectId, projectId),
          sql`${schema.findings.sampleTraceIds} && ARRAY[${sql.join(
            ids.map((id) => sql`${id}`),
            sql`, `,
          )}]::text[]`,
        ),
      );
    const expiredIds = new Set(ids);
    for (const row of matchingFindings) {
      await tx
        .update(schema.findings)
        .set({ sampleTraceIds: row.traceIds?.filter((id) => !expiredIds.has(id)) })
        .where(eq(schema.findings.id, row.id));
    }
    await tx
      .delete(schema.traces)
      .where(
        and(
          eq(schema.traces.workspaceId, workspaceId),
          eq(schema.traces.projectId, projectId),
          inArray(schema.traces.traceId, ids),
        ),
      );
    return ids.length;
  });
}

async function projectHasPayloads(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  projectId: string,
) {
  const [row] = await tx
    .select({ key: schema.spans.payloadRef })
    .from(schema.spans)
    .where(and(eq(schema.spans.projectId, projectId), sql`${schema.spans.payloadRef} IS NOT NULL`))
    .limit(1);
  return Boolean(row);
}

export async function purgeProject(
  workspaceId: string,
  projectId: string,
  deleteProjectObjects: (projectId: string, hasPayloads: boolean) => Promise<void>,
) {
  return getDb().transaction(async (tx) => {
    const scope = and(
      eq(schema.projects.id, projectId),
      eq(schema.projects.workspaceId, workspaceId),
    );
    const [project] = await tx
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(scope)
      .for("update");
    if (!project) return 0;
    await deleteProjectObjects(project.id, await projectHasPayloads(tx, project.id));
    await tx.delete(schema.projects).where(scope);
    return 1;
  });
}

export async function purgeWorkspace(
  workspaceId: string,
  deleteProjectObjects: (projectId: string, hasPayloads: boolean) => Promise<void>,
) {
  return getDb().transaction(async (tx) => {
    const [workspace] = await tx
      .select({ id: schema.workspaces.id })
      .from(schema.workspaces)
      .where(eq(schema.workspaces.id, workspaceId))
      .for("update");
    if (!workspace) return 0;
    const projects = await tx
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(eq(schema.projects.workspaceId, workspaceId))
      .orderBy(schema.projects.id)
      .for("update");
    for (const project of projects) {
      await deleteProjectObjects(project.id, await projectHasPayloads(tx, project.id));
    }
    await tx.delete(schema.sessions).where(like(schema.sessions.id, `${workspaceId}:%`));
    await tx
      .delete(schema.verifications)
      .where(eq(schema.verifications.identifier, `leanloop-sign-in:${workspaceId}`));
    await tx.delete(schema.organizations).where(eq(schema.organizations.id, workspaceId));
    return 1;
  });
}
