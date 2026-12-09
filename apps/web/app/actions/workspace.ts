"use server";

import { createHash, randomBytes } from "node:crypto";
import { getWorkspaceContext } from "@/lib/data";
import { createRepos } from "@leanloop/db";
import { revalidatePath } from "next/cache";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";

export type ProjectActionState =
  | { ok: true; projectName: string }
  | { ok: false; error: string }
  | null;

export type KeyActionState =
  | { ok: true; fullKey: string; keyName: string }
  | { ok: false; error: string }
  | null;

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function createProjectAction(
  _prev: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const workspace = await getWorkspaceContext();
  if (!workspace || !["owner", "admin"].includes(workspace.role)) {
    return { ok: false, error: "Workspace administrator access is required." };
  }

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { ok: false, error: "Project name must be at least 2 characters." };

  const slug = slugify(String(formData.get("slug") ?? "") || name);
  if (!slug) return { ok: false, error: "Project slug could not be derived." };

  try {
    const repos = createRepos({ workspaceId: workspace.workspaceId });
    await repos.createProject({ name, slug, payloadMode: "truncated", idleWindowSec: 90 });
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    return { ok: true, projectName: name };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("unique") || message.includes("duplicate")) {
      return { ok: false, error: "A project with that slug already exists." };
    }
    return { ok: false, error: "Could not create the project." };
  }
}

export async function createApiKeyAction(
  _prev: KeyActionState,
  formData: FormData,
): Promise<KeyActionState> {
  const workspace = await getWorkspaceContext();
  if (!workspace || !["owner", "admin"].includes(workspace.role)) {
    return { ok: false, error: "Workspace administrator access is required." };
  }

  const name = String(formData.get("name") ?? "").trim() || "Default key";
  const projectId = String(formData.get("projectId") ?? "");
  const scopes = formData.getAll("scopes").map(String).filter(Boolean);
  const keyScopes = scopes.length > 0 ? scopes : ["ingest"];

  try {
    const keyBytes = randomBytes(32);
    const keyString = keyBytes.toString("hex");
    const keyHash = createHash("sha256")
      .update(keyString + pepper)
      .digest("hex");
    const prefix = keyString.slice(0, 12);

    const repos = createRepos({ workspaceId: workspace.workspaceId });
    if (!projectId || !(await repos.getProject(projectId))) {
      return { ok: false, error: "Select a project in this workspace." };
    }
    await repos.createApiKey({
      projectId: projectId || undefined,
      name,
      prefix,
      keyHash,
      scopes: keyScopes,
    });

    revalidatePath("/dashboard/settings");
    return { ok: true, fullKey: keyString, keyName: name };
  } catch {
    return { ok: false, error: "Could not create the API key." };
  }
}

export async function revokeApiKeyAction(formData: FormData): Promise<void> {
  const workspace = await getWorkspaceContext();
  if (!workspace || !["owner", "admin"].includes(workspace.role)) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const repos = createRepos({ workspaceId: workspace.workspaceId });
  await repos.revokeApiKey(id);
  revalidatePath("/dashboard/settings");
}
