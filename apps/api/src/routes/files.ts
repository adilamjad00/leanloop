import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  completeUpload,
  createUploadSession,
  getUploadProgress,
  getUploadSession,
} from "../services/file-upload";

const completeUploadSchema = z.object({
  uploadId: z.guid(),
  fileSize: z.number().int().positive(),
});

function getUploadProject(request: FastifyRequest) {
  return request.projectKey?.scopes.includes("ingest") ? request.projectKey.projectId : null;
}

export async function filesRoute(app: FastifyInstance) {
  // Request signed upload URL
  app.post<{ Body: { projectId: string } }>(
    "/v1/files/upload/request",
    {
      schema: {
        body: {
          type: "object",
          required: ["projectId"],
          properties: {
            projectId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const { projectId } = request.body;
      const authorizedProject = getUploadProject(request);
      if (!authorizedProject) return reply.code(401).send({ error: "Project ingest key required" });
      if (projectId !== authorizedProject)
        return reply.code(403).send({ error: "Project access denied" });

      try {
        const session = await createUploadSession(projectId);

        return reply.code(200).send({
          uploadId: session.uploadId,
          uploadUrl: session.uploadUrl,
          expiresAt: session.expiresAt,
          maxFileSize: 200 * 1024 * 1024, // 200 MB
          instructions: "PUT your JSONL file to the uploadUrl. Call /complete after upload.",
        });
      } catch (_error) {
        request.log.warn("Object upload request failed");
        return reply.code(500).send({
          error: "Failed to create upload session",
        });
      }
    },
  );

  // Complete upload and trigger import
  app.post<{ Body: z.infer<typeof completeUploadSchema> }>(
    "/v1/files/upload/complete",
    {
      schema: {},
    },
    async (request, reply) => {
      const body = request.body as Record<string, unknown>;

      try {
        const validated = completeUploadSchema.parse(body);

        const authorizedProject = getUploadProject(request);
        if (!authorizedProject)
          return reply.code(401).send({ error: "Project ingest key required" });
        const pending = await getUploadSession(validated.uploadId);
        if (!pending || pending.projectId !== authorizedProject) {
          return reply.code(404).send({ error: "Upload session not found" });
        }
        const session = await completeUpload(validated.uploadId, validated.fileSize);

        if (!session) {
          return reply.code(404).send({
            error: "Upload session not found",
          });
        }

        // TODO: Enqueue import-file job to worker
        const jobId = `import-${session.uploadId}`;

        return reply.code(202).send({
          status: "accepted",
          jobId,
          message: "File import started",
          uploadId: session.uploadId,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: "Validation failed",
            details: error.issues,
          });
        }
        throw error;
      }
    },
  );

  // Get upload progress
  app.get<{ Params: { uploadId: string } }>(
    "/v1/files/upload/:uploadId/progress",
    {
      schema: {
        params: {
          type: "object",
          required: ["uploadId"],
          properties: {
            uploadId: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      const { uploadId } = request.params as { uploadId: string };

      try {
        const authorizedProject = getUploadProject(request);
        if (!authorizedProject)
          return reply.code(401).send({ error: "Project ingest key required" });
        const session = await getUploadSession(uploadId);

        if (!session || session.projectId !== authorizedProject) {
          return reply.code(404).send({ error: "Upload session not found" });
        }

        const progress = getUploadProgress(uploadId);

        return {
          uploadId,
          status: session.status,
          progress, // 0-100
          fileSize: session.fileSize,
          uploadedAt: session.uploadedAt,
        };
      } catch (_error) {
        request.log.warn("Object upload request failed");
        return reply.code(500).send({
          error: "Failed to get upload progress",
        });
      }
    },
  );
}
