import type { Queue } from "bullmq";
import { getDb, schema } from "@leanloop/db";
import { eq } from "drizzle-orm";
import pino from "pino";
import type { RetentionJob } from "../processors/retention";

const logger = pino();

// Schedule retention jobs daily
export async function scheduleRetentionJobs(queue: Queue<RetentionJob>) {
  logger.info("[retention-scheduler] Starting retention job scheduler");

  // Run daily at midnight UTC
  const dailyJob = async () => {
    try {
      const db = getDb();

      // Get all projects for daily trace cleanup
      const projects = await db.query.projects.findMany();

      for (const project of projects) {
        // Schedule old trace cleanup for each project
        await queue.add(
          `retention-old-traces-${project.id}`,
          {
            workspaceId: project.workspaceId,
            projectId: project.id,
            type: "old_traces",
            retentionDays: 90, // Keep last 90 days
          },
          {
            repeat: {
              pattern: "0 0 * * *", // Daily at midnight UTC
            },
            defaultJobOptions: {
              attempts: 3,
              backoff: {
                type: "exponential",
                delay: 2000,
              },
            },
          },
        );
      }

      logger.info("[retention-scheduler] Scheduled old trace cleanup for all projects");
    } catch (error) {
      logger.error({ error }, "[retention-scheduler] Failed to schedule retention jobs");
    }
  };

  // Run immediately and then daily
  await dailyJob();

  // Check for scheduled deletions (projects marked for deletion)
  setInterval(async () => {
    try {
      const db = getDb();

      // Check for projects with deletedAt set (soft delete)
      // If your schema has a deletedAt column, uncomment:
      // const deletedProjects = await db.query.projects.findMany({
      //   where: isNotNull(schema.projects.deletedAt),
      // });
      //
      // for (const project of deletedProjects) {
      //   await queue.add(
      //     `retention-project-deletion-${project.id}`,
      //     {
      //       workspaceId: project.workspaceId,
      //       projectId: project.id,
      //       type: "project_deletion",
      //     },
      //     { attempts: 3 }
      //   );
      // }
    } catch (error) {
      logger.error(
        { error },
        "[retention-scheduler] Failed to check for project deletions",
      );
    }
  }, 3600000); // Check every hour
}

// Trigger manual project deletion
export async function scheduleProjectDeletion(queue: Queue<RetentionJob>, projectId: string, workspaceId: string) {
  try {
    await queue.add(
      `retention-project-deletion-${projectId}`,
      {
        workspaceId,
        projectId,
        type: "project_deletion",
      },
      {
        attempts: 3,
        priority: 10, // High priority for deletions
      },
    );

    logger.info(`[retention-scheduler] Scheduled deletion for project ${projectId}`);
  } catch (error) {
    logger.error({ error, projectId }, "[retention-scheduler] Failed to schedule project deletion");
    throw error;
  }
}

// Trigger manual workspace deletion
export async function scheduleWorkspaceDeletion(queue: Queue<RetentionJob>, workspaceId: string) {
  try {
    await queue.add(
      `retention-workspace-deletion-${workspaceId}`,
      {
        workspaceId,
        type: "workspace_deletion",
      },
      {
        attempts: 3,
        priority: 10, // High priority for deletions
      },
    );

    logger.info(`[retention-scheduler] Scheduled deletion for workspace ${workspaceId}`);
  } catch (error) {
    logger.error({ error, workspaceId }, "[retention-scheduler] Failed to schedule workspace deletion");
    throw error;
  }
}
