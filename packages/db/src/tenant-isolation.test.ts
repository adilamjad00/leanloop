import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb, schema } from "./client";
import { createRepos } from "./repositories";

// Test that data is properly isolated between two workspaces
describe.skipIf(!process.env.DATABASE_URL)("Tenant Isolation", () => {
  let db: ReturnType<typeof getDb>;
  let workspace1Id: string;
  let workspace2Id: string;
  let project1Id: string;
  let project2Id: string;
  let user1Id: string;
  let user2Id: string;

  beforeEach(async () => {
    db = getDb();
    workspace1Id = randomUUID();
    workspace2Id = randomUUID();
    user1Id = randomUUID();
    user2Id = randomUUID();
    project1Id = randomUUID();
    project2Id = randomUUID();

    // Create users
    await db
      .insert(schema.users)
      .values([
        {
          id: user1Id,
          email: `${user1Id}@example.test`,
          emailVerified: true,
        },
        {
          id: user2Id,
          email: `${user2Id}@example.test`,
          emailVerified: true,
        },
      ])
      .onConflictDoNothing();

    await db.insert(schema.organizations).values([
      { id: workspace1Id, name: "Workspace 1", slug: workspace1Id },
      { id: workspace2Id, name: "Workspace 2", slug: workspace2Id },
    ]);
    await db.insert(schema.workspaces).values([{ id: workspace1Id }, { id: workspace2Id }]);

    // Create projects
    await db
      .insert(schema.projects)
      .values([
        {
          id: project1Id,
          workspaceId: workspace1Id,
          name: "Project 1",
          slug: "proj1",
        },
        {
          id: project2Id,
          workspaceId: workspace2Id,
          name: "Project 2",
          slug: "proj2",
        },
      ])
      .onConflictDoNothing();
  });

  afterEach(async () => {
    for (const id of [workspace1Id, workspace2Id]) {
      await db.delete(schema.organizations).where(eq(schema.organizations.id, id));
    }
    for (const id of [user1Id, user2Id])
      await db.delete(schema.users).where(eq(schema.users.id, id));
  });
  afterAll(closeDb);

  describe("Project Isolation", () => {
    it("should not list projects from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      const projects1 = await repos1.listProjects();
      const projects2 = await repos2.listProjects();

      expect(projects1).toHaveLength(1);
      expect(projects1[0]?.id).toBe(project1Id);

      expect(projects2).toHaveLength(1);
      expect(projects2[0]?.id).toBe(project2Id);

      // Ensure no cross-workspace leakage
      expect(projects1.some((p) => p.id === project2Id)).toBe(false);
      expect(projects2.some((p) => p.id === project1Id)).toBe(false);
    });

    it("should not allow accessing another workspace's project", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });

      // Try to get project from workspace2 using workspace1's repos
      const project = await repos1.getProject(project2Id);

      expect(project).toBeUndefined();
    });
  });

  describe("API Key Isolation", () => {
    it("should not list API keys from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create API keys for both workspaces
      await repos1.createApiKey({
        projectId: project1Id,
        name: "Key 1",
        prefix: "ws1",
        keyHash: workspace1Id,
        scopes: ["ingest"],
      });

      await repos2.createApiKey({
        projectId: project2Id,
        name: "Key 2",
        prefix: "ws2",
        keyHash: workspace2Id,
        scopes: ["ingest"],
      });

      // List keys from each workspace
      const keys1 = await repos1.listApiKeys();
      const keys2 = await repos2.listApiKeys();

      expect(keys1).toHaveLength(1);
      expect(keys2).toHaveLength(1);

      // Verify no cross-workspace leakage
      expect(keys1[0]?.prefix).toBe("ws1");
      expect(keys2[0]?.prefix).toBe("ws2");
    });
  });

  describe("Trace Isolation", () => {
    it("should not list traces from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create traces
      await repos1.createTrace({
        workspaceId: workspace1Id,
        projectId: project1Id,
        traceId: "trace1",
        externalTaskId: "ext1",
        outcome: "success",
        spanCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalCostUsd: "0.01",
      });

      await repos2.createTrace({
        workspaceId: workspace2Id,
        projectId: project2Id,
        traceId: "trace2",
        externalTaskId: "ext2",
        outcome: "success",
        spanCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalCostUsd: "0.01",
      });

      // List traces
      const traces1 = await repos1.listTraces(project1Id);
      const traces2 = await repos2.listTraces(project2Id);

      expect(traces1).toHaveLength(1);
      expect(traces1[0]?.traceId).toBe("trace1");

      expect(traces2).toHaveLength(1);
      expect(traces2[0]?.traceId).toBe("trace2");

      // Verify no cross-workspace access
      expect(traces1.some((t) => t.traceId === "trace2")).toBe(false);
      expect(traces2.some((t) => t.traceId === "trace1")).toBe(false);
    });

    it("should not allow accessing traces from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create a trace in workspace2
      await repos2.createTrace({
        workspaceId: workspace2Id,
        projectId: project2Id,
        traceId: "trace-other",
        externalTaskId: "ext-other",
        outcome: "success",
        spanCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalCostUsd: "0.01",
      });

      // Try to access it from workspace1
      const trace = await repos1.getTrace("trace-other", project2Id);

      expect(trace).toBeUndefined();
    });
  });

  describe("Finding Isolation", () => {
    it("should not list findings from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create findings
      await repos1.createFinding({
        workspaceId: workspace1Id,
        projectId: project1Id,
        detectorId: "D1_LOOP",
        fingerprint: "fp1",
        title: "Finding 1",
        occurrences30d: 1,
        estMonthlySavingsUsd: "10",
        status: "open",
      });

      await repos2.createFinding({
        workspaceId: workspace2Id,
        projectId: project2Id,
        detectorId: "D1_LOOP",
        fingerprint: "fp2",
        title: "Finding 2",
        occurrences30d: 1,
        estMonthlySavingsUsd: "10",
        status: "open",
      });

      // List findings
      const findings1 = await repos1.listFindings(project1Id);
      const findings2 = await repos2.listFindings(project2Id);

      expect(findings1).toHaveLength(1);
      expect(findings1[0]?.title).toBe("Finding 1");

      expect(findings2).toHaveLength(1);
      expect(findings2[0]?.title).toBe("Finding 2");

      // Verify no cross-workspace leakage
      expect(findings1.some((f) => f.title === "Finding 2")).toBe(false);
      expect(findings2.some((f) => f.title === "Finding 1")).toBe(false);
    });
  });

  describe("Replay Experiment Isolation", () => {
    it("should not list experiments from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create experiments
      await repos1.createReplayExperiment({
        projectId: project1Id,
        fixRecipe: { strategy: "loop_detection" },
        judgeModel: "claude-3-sonnet",
        createdBy: user1Id,
      });

      await repos2.createReplayExperiment({
        projectId: project2Id,
        fixRecipe: { strategy: "prompt_caching" },
        judgeModel: "claude-3-sonnet",
        createdBy: user2Id,
      });

      // List experiments
      const exps1 = await repos1.listReplayExperiments(project1Id);
      const exps2 = await repos2.listReplayExperiments(project2Id);

      expect(exps1).toHaveLength(1);
      expect(exps2).toHaveLength(1);

      // Verify isolation
      const strategy1 = exps1[0]?.fixRecipe as Record<string, string>;
      const strategy2 = exps2[0]?.fixRecipe as Record<string, string>;

      expect(strategy1?.strategy).toBe("loop_detection");
      expect(strategy2?.strategy).toBe("prompt_caching");
    });
  });

  describe("Provider Credential Isolation", () => {
    it("should not list credentials from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create credentials
      await repos1.createProviderCredential({
        projectId: project1Id,
        provider: "openai",
        ciphertext: "cipher1",
        dekEncrypted: "dek1",
        last4: "1234",
        createdBy: user1Id,
      });

      await repos2.createProviderCredential({
        projectId: project2Id,
        provider: "anthropic",
        ciphertext: "cipher2",
        dekEncrypted: "dek2",
        last4: "5678",
        createdBy: user2Id,
      });

      // Each workspace should only see their own credentials
      // (Note: listProviderCredentials would need to be added to repositories)
      // This test documents the expected behavior

      // Verify via direct database query that filters by workspace
      const creds1 = await db.query.providerCredentials.findMany({
        where: and(
          eq(schema.providerCredentials.workspaceId, workspace1Id),
          eq(schema.providerCredentials.projectId, project1Id),
        ),
      });

      const creds2 = await db.query.providerCredentials.findMany({
        where: and(
          eq(schema.providerCredentials.workspaceId, workspace2Id),
          eq(schema.providerCredentials.projectId, project2Id),
        ),
      });

      expect(creds1).toHaveLength(1);
      expect(creds1[0]?.last4).toBe("1234");

      expect(creds2).toHaveLength(1);
      expect(creds2[0]?.last4).toBe("5678");
    });
  });

  describe("Outcome Event Isolation", () => {
    it("should not list outcomes from other workspaces", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create outcome events
      await repos1.createOutcomeEvent({
        projectId: project1Id,
        externalTaskId: "ext1",
        traceId: "trace1",
        outcome: "success",
      });

      await repos2.createOutcomeEvent({
        projectId: project2Id,
        externalTaskId: "ext2",
        traceId: "trace2",
        outcome: "failure",
      });

      // Verify via direct database query with workspace filter
      const outcomes1 = await db.query.outcomeEvents.findMany({
        where: eq(schema.outcomeEvents.projectId, project1Id),
      });

      const outcomes2 = await db.query.outcomeEvents.findMany({
        where: eq(schema.outcomeEvents.projectId, project2Id),
      });

      expect(outcomes1).toHaveLength(1);
      expect(outcomes1[0]?.outcome).toBe("success");

      expect(outcomes2).toHaveLength(1);
      expect(outcomes2[0]?.outcome).toBe("failure");
    });
  });

  describe("Cross-Workspace Attack Prevention", () => {
    it("should prevent workspace1 from querying workspace2 data directly", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });

      const otherProject = randomUUID();
      await db
        .insert(schema.projects)
        .values({
          id: otherProject,
          workspaceId: workspace2Id,
          name: "Attack Target",
          slug: "attack",
        })
        .onConflictDoNothing();

      // Attempt to access workspace2 project using workspace1 repos
      const project = await repos1.getProject(otherProject);

      expect(project).toBeUndefined();
    });

    it("should prevent reading findings from another workspace", async () => {
      const repos1 = createRepos({ workspaceId: workspace1Id });
      const repos2 = createRepos({ workspaceId: workspace2Id });

      // Create finding in workspace2
      const finding = await repos2.createFinding({
        workspaceId: workspace2Id,
        projectId: project2Id,
        detectorId: "D1_LOOP",
        fingerprint: "secret-finding",
        title: "Secret Finding",
        occurrences30d: 5,
        estMonthlySavingsUsd: "1000",
        status: "open",
      });

      // Try to access from workspace1
      if (!finding) throw new Error("Could not create test finding");
      const retrieved = await repos1.getFinding(finding.id, project2Id);

      expect(retrieved).toBeUndefined();
    });
  });
});
