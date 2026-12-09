import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { closeDb, getDb, schema } from "./client";
import { createRepos } from "./repositories";
import { expireProjectTraces, purgeProject, purgeWorkspace } from "./retention";

describe.skipIf(!process.env.DATABASE_URL)("scoped retention with PostgreSQL", () => {
  const workspaceA = randomUUID();
  const workspaceB = randomUUID();
  const projectA = randomUUID();
  const projectB = randomUUID();
  const past = new Date("2025-01-01T00:00:00Z");
  const current = new Date("2026-01-01T00:00:00Z");
  const cutoff = new Date("2025-06-01T00:00:00Z");
  const payload = `payloads/${projectA}/old.json.br`;

  beforeAll(async () => {
    const db = getDb();
    for (const [workspaceId, projectId] of [
      [workspaceA, projectA],
      [workspaceB, projectB],
    ] as const) {
      await db
        .insert(schema.organizations)
        .values({ id: workspaceId, slug: workspaceId, name: "Retention test" });
      await db.insert(schema.workspaces).values({ id: workspaceId });
      await db
        .insert(schema.projects)
        .values({ id: projectId, workspaceId, slug: "retention", name: "Retention test" });
      for (const [traceId, date] of [
        ["old", past],
        ["recent", current],
      ] as const) {
        await db
          .insert(schema.traces)
          .values({ projectId, workspaceId, traceId, firstSeenAt: date, lastSeenAt: date });
        await db.insert(schema.spans).values({
          projectId,
          workspaceId,
          traceId,
          spanId: "root",
          kind: "agent",
          name: "root",
          startTime: date,
          endTime: date,
          payloadRef: projectId === projectA && traceId === "old" ? payload : null,
        });
      }
    }
    await db.insert(schema.findings).values({
      workspaceId: workspaceA,
      projectId: projectA,
      detectorId: "test",
      fingerprint: "test",
      title: "Retention test",
      sampleTraceIds: ["old", "recent"],
    });
  });

  afterAll(async () => {
    const db = getDb();
    for (const id of [workspaceA, workspaceB])
      await db.delete(schema.organizations).where(eq(schema.organizations.id, id));
    await closeDb();
  });

  it("rejects mutations for projects owned by another workspace", async () => {
    const repos = createRepos({ workspaceId: workspaceA });
    await expect(
      repos.createOutcomeEvent({ projectId: projectB, outcome: "success" }),
    ).rejects.toThrow("Project not found");
    await expect(repos.listDetectorHits(projectB)).resolves.toEqual([]);
    const remove = vi.fn();
    await expect(purgeProject(workspaceA, projectB, remove)).resolves.toBe(0);
    expect(remove).not.toHaveBeenCalled();
  });

  it("retains rows after a storage error and then expires only the scoped trace", async () => {
    const a = createRepos({ workspaceId: workspaceA });
    const b = createRepos({ workspaceId: workspaceB });
    await expect(
      expireProjectTraces(workspaceA, projectA, cutoff, async () => {
        throw new Error("storage unavailable");
      }),
    ).rejects.toThrow("storage unavailable");
    expect(await a.getTrace("old", projectA)).toBeDefined();

    const remove = vi.fn(async (_keys: string[]) => {});
    await expect(expireProjectTraces(workspaceA, projectA, cutoff, remove)).resolves.toBe(1);
    expect(remove).toHaveBeenCalledWith([payload]);
    expect(await a.getSpans("old", projectA)).toHaveLength(0);
    expect(await a.getTrace("recent", projectA)).toBeDefined();
    expect(await b.getTrace("old", projectB)).toBeDefined();
    expect((await a.listFindings(projectA))[0]?.sampleTraceIds).toEqual(["recent"]);
    await expect(expireProjectTraces(workspaceA, projectA, cutoff, remove)).resolves.toBe(0);
  });

  it("purges the workspace and leaves the other workspace intact", async () => {
    const remove = vi.fn(async (_projectId: string) => {});
    await expect(purgeWorkspace(workspaceA, remove)).resolves.toBe(1);
    expect(remove).toHaveBeenCalledWith(projectA, false);
    expect(await createRepos({ workspaceId: workspaceA }).getProject(projectA)).toBeUndefined();
    expect(await createRepos({ workspaceId: workspaceB }).getProject(projectB)).toBeDefined();
    await expect(purgeWorkspace(workspaceA, remove)).resolves.toBe(0);
  });
});
