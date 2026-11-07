"use server";

import { createHash, randomBytes } from "crypto";
import { z } from "zod";
import { createRepos } from "@leanloop/db";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";

const createApiKeySchema = z.object({
  projectId: z.string().uuid().optional(),
  name: z.string().min(1).max(100),
  scopes: z.array(z.enum(["ingest", "read"])).min(1),
});

export async function createApiKey(
  workspaceId: string,
  input: z.infer<typeof createApiKeySchema>,
) {
  try {
    const validated = createApiKeySchema.parse(input);

    // Generate random key
    const keyBytes = randomBytes(32);
    const keyString = keyBytes.toString("hex");
    const keyHash = createHash("sha256")
      .update(keyString + pepper)
      .digest("hex");
    const prefix = keyString.slice(0, 12);

    const repos = createRepos({ workspaceId });
    const apiKey = await repos.createApiKey({
      projectId: validated.projectId,
      name: validated.name,
      prefix,
      keyHash,
      scopes: validated.scopes,
    });

    // Return the full key only once
    return {
      success: true,
      apiKey: {
        id: apiKey?.id,
        prefix: apiKey?.prefix,
        name: apiKey?.name,
        scopes: apiKey?.scopes,
      },
      fullKey: keyString,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: "Failed to create API key" };
  }
}

export async function listApiKeys(workspaceId: string) {
  try {
    const repos = createRepos({ workspaceId });
    const apiKeys = await repos.listApiKeys();

    // Filter out keyHash before returning
    return {
      success: true,
      apiKeys: apiKeys.map((k) => ({
        id: k.id,
        projectId: k.projectId,
        name: k.name,
        prefix: k.prefix,
        scopes: k.scopes,
        lastUsedAt: k.lastUsedAt,
        revokedAt: k.revokedAt,
        createdAt: k.createdAt,
      })),
    };
  } catch (error) {
    return { success: false, error: "Failed to list API keys" };
  }
}

export async function revokeApiKey(workspaceId: string, apiKeyId: string) {
  try {
    const repos = createRepos({ workspaceId });
    const apiKey = await repos.revokeApiKey(apiKeyId);

    if (!apiKey) {
      return { success: false, error: "API key not found" };
    }

    return { success: true, apiKey };
  } catch (error) {
    return { success: false, error: "Failed to revoke API key" };
  }
}
