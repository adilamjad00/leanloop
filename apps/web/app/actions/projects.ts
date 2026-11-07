"use server";

import { createRepos } from "@leanloop/db";
import { headers } from "next/headers";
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
    const validated = createProjectSchema.parse(input);

    const repos = createRepos({ workspaceId });
    const project = await repos.createProject(validated);

    return { success: true, project };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: "Failed to create project" };
  }
}

export async function listProjects(workspaceId: string) {
  try {
    const repos = createRepos({ workspaceId });
    const projects = await repos.listProjects();
    return { success: true, projects };
  } catch (error) {
    return { success: false, error: "Failed to list projects" };
  }
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  input: Partial<z.infer<typeof createProjectSchema>>,
) {
  try {
    const repos = createRepos({ workspaceId });
    const project = await repos.updateProject(projectId, input);

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    return { success: true, project };
  } catch (error) {
    return { success: false, error: "Failed to update project" };
  }
}
