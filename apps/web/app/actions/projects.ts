"use server";

import { getWorkspaceContext } from "@/lib/data";
import { createRepos } from "@leanloop/db";
import { z } from "zod";

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/),
  payloadMode: z.enum(["full", "truncated", "hash_only"]).default("truncated"),
  idleWindowSec: z.number().int().min(1).max(3600).default(60),
});

export async function createProject(
  workspaceId: string,
  input: z.infer<typeof createProjectSchema>,
) {
  try {
    const workspace = await getWorkspaceContext();
    if (workspace?.workspaceId !== workspaceId || !["owner", "admin"].includes(workspace.role)) {
      return { success: false, error: "Workspace administrator access is required" };
    }
    const validated = createProjectSchema.parse(input);

    const repos = createRepos({ workspaceId });
    const project = await repos.createProject(validated);

    return { success: true, project };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues };
    }
    return { success: false, error: "Failed to create project" };
  }
}

export async function listProjects(workspaceId: string) {
  try {
    const workspace = await getWorkspaceContext();
    if (workspace?.workspaceId !== workspaceId || !["owner", "admin"].includes(workspace.role)) {
      return { success: false, error: "Workspace administrator access is required" };
    }
    const repos = createRepos({ workspaceId });
    const projects = await repos.listProjects();
    return { success: true, projects };
  } catch (_error) {
    return { success: false, error: "Failed to list projects" };
  }
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  input: Partial<z.infer<typeof createProjectSchema>>,
) {
  try {
    const workspace = await getWorkspaceContext();
    if (workspace?.workspaceId !== workspaceId || !["owner", "admin"].includes(workspace.role)) {
      return { success: false, error: "Workspace administrator access is required" };
    }
    const repos = createRepos({ workspaceId });
    const validated = createProjectSchema.partial().parse(input);
    const project = await repos.updateProject(projectId, validated);

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    return { success: true, project };
  } catch (_error) {
    return { success: false, error: "Failed to update project" };
  }
}
