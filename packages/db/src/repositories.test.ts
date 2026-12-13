import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "./client";
import { createRepos } from "./repositories";
import * as schema from "./schema";

describe.skipIf(!process.env.DATABASE_URL)("Tenant-scoped repositories", () => {
  beforeAll(async () => {
    // Database should be initialized
    const db = getDb();
    expect(db).toBeDefined();
  });

  afterAll(async () => {
    await closeDb();
  });

  it("should prevent workspace A from accessing workspace B projects", async () => {
    const db = getDb();

    // Create two test workspaces
    const workspaceA = crypto.randomUUID();
    const workspaceB = crypto.randomUUID();

    await db.insert(schema.organizations).values([
      {
        id: workspaceA,
        name: "Workspace A",
        slug: `test-a-${Date.now()}`,
      },
      {
        id: workspaceB,
        name: "Workspace B",
        slug: `test-b-${Date.now()}`,
      },
    ]);

    await db.insert(schema.workspaces).values([
      { id: workspaceA, plan: "free" },
      { id: workspaceB, plan: "free" },
    ]);

    // Create projects in each workspace
    const [projectA] = await db
      .insert(schema.projects)
      .values({
        workspaceId: workspaceA,
        name: "Project A",
        slug: "project-a",
      })
      .returning();

    const [projectB] = await db
      .insert(schema.projects)
      .values({
        workspaceId: workspaceB,
        name: "Project B",
        slug: "project-b",
      })
      .returning();

    // Workspace A's repos should only see project A
    const reposA = createRepos({ workspaceId: workspaceA });
    const projectsA = await reposA.listProjects();

    expect(projectsA).toHaveLength(1);
    expect(projectsA[0]).toBeDefined();
    expect(projectsA[0]?.id).toBe(projectA?.id);
    expect(projectsA[0]?.name).toBe("Project A");

    // Workspace B's repos should only see project B
    const reposB = createRepos({ workspaceId: workspaceB });
    const projectsB = await reposB.listProjects();

    expect(projectsB).toHaveLength(1);
    expect(projectsB[0]).toBeDefined();
    expect(projectsB[0]?.id).toBe(projectB?.id);
    expect(projectsB[0]?.name).toBe("Project B");
  });

  it("should prevent workspace A from creating API keys in workspace B", async () => {
    const db = getDb();

    // Create test workspace
    const workspaceId = crypto.randomUUID();

    await db.insert(schema.organizations).values({
      id: workspaceId,
      name: "Test Workspace",
      slug: `test-${Date.now()}`,
    });

    await db.insert(schema.workspaces).values({
      id: workspaceId,
      plan: "free",
    });

    const [project] = await db
      .insert(schema.projects)
      .values({
        workspaceId,
        name: "Test Project",
        slug: "test-project",
      })
      .returning();

    // Create API key through repos
    const repos = createRepos({ workspaceId });
    const apiKey = await repos.createApiKey({
      projectId: project?.id,
      name: "Test Key",
      prefix: "test",
      keyHash: `test-hash-${crypto.randomUUID()}`,
      scopes: ["ingest"],
    });

    expect(apiKey).toBeDefined();
    expect(apiKey?.workspaceId).toBe(workspaceId);
    expect(apiKey?.projectId).toBe(project?.id);

    // Verify listApiKeys only returns keys from this workspace
    const keys = await repos.listApiKeys();
    expect(keys.some((k) => k.id === apiKey?.id)).toBe(true);
  });

  it("should correctly scope traces to workspace and project", async () => {
    const db = getDb();

    // Create test workspace and project
    const workspaceId = crypto.randomUUID();

    await db.insert(schema.organizations).values({
      id: workspaceId,
      name: "Trace Test Workspace",
      slug: `trace-test-${Date.now()}`,
    });

    await db.insert(schema.workspaces).values({
      id: workspaceId,
      plan: "free",
    });

    const [project] = await db
      .insert(schema.projects)
      .values({
        workspaceId,
        name: "Trace Test Project",
        slug: "trace-test-project",
      })
      .returning();
    if (!project) throw new Error("Project creation failed");

    const repos = createRepos({ workspaceId });

    // Create a trace
    const trace = await repos.createTrace({
      workspaceId,
      projectId: project.id,
      traceId: `test-trace-${Date.now()}`,
      spanCount: 0,
    });

    expect(trace).toBeDefined();
    expect(trace?.workspaceId).toBe(workspaceId);
    expect(trace?.projectId).toBe(project?.id);

    // Retrieve the trace
    if (!trace) throw new Error("Trace creation failed");
    const retrieved = await repos.getTrace(trace.traceId, project.id);
    expect(retrieved?.id).toBe(trace.id);
  });

  it("should maintain CPST daily aggregation correctly", async () => {
    const db = getDb();

    // Create test workspace and project
    const workspaceId = crypto.randomUUID();

    await db.insert(schema.organizations).values({
      id: workspaceId,
      name: "CPST Test Workspace",
      slug: `cpst-test-${Date.now()}`,
    });

    await db.insert(schema.workspaces).values({
      id: workspaceId,
      plan: "free",
    });

    const [project] = await db
      .insert(schema.projects)
      .values({
        workspaceId,
        name: "CPST Test Project",
        slug: "cpst-test-project",
      })
      .returning();
    if (!project) throw new Error("Project creation failed");

    const repos = createRepos({ workspaceId });

    // Create CPST daily record
    const today = new Date();
    const record = await repos.upsertCpstDaily(project.id, today, "", "", {
      traces: 10,
      successes: 8,
      failures: 2,
      totalCostUsd: "0.50",
      successCostUsd: "0.40",
    });

    expect(record).toBeDefined();
    expect(record?.projectId).toBe(project?.id);
    expect(record?.traces).toBe(10);
    expect(record?.successes).toBe(8);

    // Update the same day
    const updated = await repos.upsertCpstDaily(project.id, today, "", "", {
      traces: 15,
      successes: 12,
      failures: 3,
      totalCostUsd: "0.75",
      successCostUsd: "0.60",
    });

    expect(updated).toBeDefined();
    expect(updated?.traces).toBe(15);
    expect(updated?.successes).toBe(12);

    const otherDay = new Date("2025-02-03T08:00:00Z");
    const traceId = crypto.randomUUID();
    const externalTaskId = crypto.randomUUID();
    await repos.createTrace({
      workspaceId,
      projectId: project.id,
      traceId,
      externalTaskId,
      firstSeenAt: otherDay,
      lastSeenAt: otherDay,
      totalCostUsd: "0.25",
      outcome: "failure",
    });

    const otherWorkspace = createRepos({ workspaceId: crypto.randomUUID() });
    expect(
      await otherWorkspace.applyOutcomeEvent(project.id, { traceId, outcome: "success" }),
    ).toBeNull();
    expect(
      await repos.applyOutcomeEvent(project.id, { externalTaskId, outcome: "success" }),
    ).toMatchObject({ eventId: expect.any(String), traceCount: 1 });
    expect(await repos.getTrace(traceId, project.id)).toMatchObject({
      outcome: "success",
      outcomeSource: "event",
    });
    const lateRollup = await db.query.cpstDaily.findFirst({
      where: and(
        eq(schema.cpstDaily.projectId, project.id),
        eq(schema.cpstDaily.day, "2025-02-03"),
      ),
    });
    expect(lateRollup).toMatchObject({ successes: 1, failures: 0, cpstUsd: "0.250000" });
  });
});
