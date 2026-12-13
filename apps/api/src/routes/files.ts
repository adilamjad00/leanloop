import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  completeUpload,
  createUploadSession,
  getUploadProgress,
  getUploadSession,
  maxUploadBytes,
} from "../services/file-upload";

const projectInput = z.object({ projectId: z.guid() });
const uploadInput = z.object({ uploadId: z.guid() });

export async function filesRoute(app: FastifyInstance) {
  app.post("/v1/files/upload/request", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(401).send({ error: "Project ingest key required" });
    }
    const input = projectInput.safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: "Invalid project ID" });
    if (input.data.projectId !== key.projectId) {
      return reply.code(403).send({ error: "Project access denied" });
    }
    try {
      const session = await createUploadSession(key.projectId, key.workspaceId);
      return {
        uploadId: session.uploadId,
        uploadUrl: session.uploadUrl,
        expiresAt: session.expiresAt,
        maxFileSize: maxUploadBytes,
        instructions: "PUT the JSONL file to uploadUrl, then call /v1/files/upload/complete.",
      };
    } catch {
      request.log.warn("Object upload request failed");
      return reply.code(503).send({ error: "File upload is unavailable" });
    }
  });

  app.post("/v1/files/upload/complete", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(401).send({ error: "Project ingest key required" });
    }
    const input = uploadInput
      .extend({ fileSize: z.number().int().positive().max(maxUploadBytes) })
      .safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: "Invalid upload ID or file size" });
    const { uploadId, fileSize } = input.data;
    const session = await getUploadSession(uploadId);
    if (
      !session ||
      session.workspaceId !== key.workspaceId ||
      session.projectId !== key.projectId
    ) {
      return reply.code(404).send({ error: "Upload session not found" });
    }
    const job = await completeUpload(uploadId, fileSize);
    if (!job)
      return reply.code(409).send({ error: "Upload missing, expired, or size does not match" });
    return reply.code(202).send({ status: "accepted", ...job });
  });

  app.get("/v1/files/upload/:uploadId/progress", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(401).send({ error: "Project ingest key required" });
    }
    const input = uploadInput.safeParse(request.params);
    if (!input.success) return reply.code(400).send({ error: "Invalid upload ID" });
    const { uploadId } = input.data;
    const session = await getUploadSession(uploadId);
    if (
      !session ||
      session.workspaceId !== key.workspaceId ||
      session.projectId !== key.projectId
    ) {
      return reply.code(404).send({ error: "Upload session not found" });
    }
    return { uploadId, ...(await getUploadProgress(uploadId)) };
  });
}
