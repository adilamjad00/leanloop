import { createRepos } from "@leanloop/db";
import { getDb, schema } from "@leanloop/db";
import { and, eq, lt } from "drizzle-orm";
import type { Job } from "bullmq";

export interface RetentionJob {
  workspaceId?: string;
  projectId?: string;
  type: "old_traces" | "project_deletion" | "workspace_deletion";
  retentionDays?: number;
}

// biome-ignore lint/suspicious/noExplicitAny: Type from database layer
export async function retentionProcessor(job: Job<RetentionJob>) {
  const { workspaceId, projectId, type, retentionDays = 90 } = job.data;

  console.log(`[retention] Processing ${type} job`);

  const db = getDb();
  let deletedCount = 0;

  try {
    switch (type) {
      case "old_traces": {
        if (!projectId || !workspaceId) {
          throw new Error("projectId and workspaceId required for old_traces");
        }

        // Calculate cutoff date (90 days ago by default)
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

        // Delete old traces and associated spans
        const oldTraces = await db
          .delete(schema.traces)
          .where(
            and(
              eq(schema.traces.projectId, projectId),
              eq(schema.traces.workspaceId, workspaceId),
              lt(schema.traces.firstSeenAt, cutoffDate),
            ),
          )
          .returning();

        deletedCount = oldTraces.length;

        // Associated spans will be cascade-deleted via foreign key

        console.log(`[retention] Deleted ${deletedCount} old traces`);
        break;
      }

      case "project_deletion": {
        if (!projectId || !workspaceId) {
          throw new Error("projectId and workspaceId required for project_deletion");
        }

        const repos = createRepos({ workspaceId });

        // Verify project exists
        const project = await repos.getProject(projectId);
        if (!project) {
          throw new Error(`Project ${projectId} not found`);
        }

        // Delete all traces, findings, experiments, and other project data
        // Cascade deletes will handle associated records
        const deletedTraces = await db
          .delete(schema.traces)
          .where(
            and(
              eq(schema.traces.projectId, projectId),
              eq(schema.traces.workspaceId, workspaceId),
            ),
          )
          .returning();

        const deletedFindings = await db
          .delete(schema.findings)
          .where(
            and(
              eq(schema.findings.projectId, projectId),
              eq(schema.findings.workspaceId, workspaceId),
            ),
          )
          .returning();

        const deletedExperiments = await db
          .delete(schema.replayExperiments)
          .where(
            and(
              eq(schema.replayExperiments.projectId, projectId),
              eq(schema.replayExperiments.workspaceId, workspaceId),
            ),
          )
          .returning();

        // Finally delete the project
        const deletedProjects = await db
          .delete(schema.projects)
          .where(
            and(
              eq(schema.projects.id, projectId),
              eq(schema.projects.workspaceId, workspaceId),
            ),
          )
          .returning();

        deletedCount = deletedTraces.length + deletedFindings.length + deletedProjects.length;

        console.log(
          `[retention] Deleted project ${projectId}: ${deletedTraces.length} traces, ${deletedFindings.length} findings, ${deletedExperiments.length} experiments`,
        );

        // TODO: Delete associated S3 objects (payloads, outputs)
        // TODO: Delete provider credentials
        // TODO: Delete API keys

        break;
      }

      case "workspace_deletion": {
        if (!workspaceId) {
          throw new Error("workspaceId required for workspace_deletion");
        }

        // Verify workspace still exists (may be already deleted)
        const workspace = await db.query.workspaces.findFirst({
          where: eq(schema.workspaces.id, workspaceId),
        });

        if (!workspace) {
          console.log(`[retention] Workspace ${workspaceId} already deleted`);
          break;
        }

        // Delete all workspace data (cascade will handle most)
        const deletedProjects = await db
          .delete(schema.projects)
          .where(eq(schema.projects.workspaceId, workspaceId))
          .returning();

        const deletedApiKeys = await db
          .delete(schema.apiKeys)
          .where(eq(schema.apiKeys.workspaceId, workspaceId))
          .returning();

        const deletedCredentials = await db
          .delete(schema.providerCredentials)
          .where(eq(schema.providerCredentials.workspaceId, workspaceId))
          .returning();

        // Delete workspace itself
        const deletedWorkspaces = await db
          .delete(schema.workspaces)
          .where(eq(schema.workspaces.id, workspaceId))
          .returning();

        deletedCount =
          deletedProjects.length +
          deletedApiKeys.length +
          deletedCredentials.length +
          deletedWorkspaces.length;

        console.log(
          `[retention] Deleted workspace ${workspaceId}: ${deletedProjects.length} projects, ${deletedApiKeys.length} API keys, ${deletedCredentials.length} credentials`,
        );

        // TODO: Delete all S3 objects for this workspace
        // TODO: Purge from search indices if using Elasticsearch

        break;
      }

      default: {
        throw new Error(`Unknown retention type: ${type}`);
      }
    }

    job.updateProgress(100);

    return {
      type,
      deletedCount,
      projectId,
      workspaceId,
    };
  } catch (error) {
    console.error(`[retention] Error: ${error}`);
    throw error;
  }
}
