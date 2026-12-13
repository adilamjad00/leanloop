import { randomUUID } from "node:crypto";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucketName, s3Client } from "@leanloop/ingest/storage";
import { Queue } from "bullmq";

export const maxUploadBytes = 200 * 1024 * 1024;
const uploadWindow = 3600;
const progressWindow = 7 * 24 * 3600;

interface UploadSession {
  uploadId: string;
  workspaceId: string;
  projectId: string;
  s3Key: string;
  expiresAt: string;
}

interface ImportFileData extends UploadSession {
  fileSize: number;
  etag?: string;
  versionId?: string;
}

let queue: Queue<ImportFileData> | undefined;

function importQueue() {
  const redis = new URL(process.env.REDIS_URL || "redis://localhost:6379");
  queue ??= new Queue("import-file", {
    connection: {
      host: redis.hostname,
      port: Number(redis.port || 6379),
      username: redis.username ? decodeURIComponent(redis.username) : undefined,
      password: redis.password ? decodeURIComponent(redis.password) : undefined,
      db: Number(redis.pathname.slice(1) || 0),
      tls: redis.protocol === "rediss:" ? {} : undefined,
    },
  });
  return queue;
}

export async function createUploadSession(projectId: string, workspaceId: string) {
  if (!process.env.S3_BUCKET) throw new Error("File import storage is unavailable");
  const uploadId = randomUUID();
  const s3Key = `uploads/${projectId}/${uploadId}/traces.jsonl`;
  const expiresAt = new Date(Date.now() + uploadWindow * 1000).toISOString();
  const session: UploadSession = { uploadId, workspaceId, projectId, s3Key, expiresAt };
  const uploadUrl = await getSignedUrl(
    s3Client,
    new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    }),
    { expiresIn: uploadWindow },
  );
  await (await importQueue().client).set(`leanloop:upload:${uploadId}`, JSON.stringify(session), {
    EX: progressWindow,
  });
  return { ...session, uploadUrl };
}

export async function getUploadSession(uploadId: string): Promise<UploadSession | null> {
  const saved = await (await importQueue().client).get(`leanloop:upload:${uploadId}`);
  return saved ? (JSON.parse(saved) as UploadSession) : null;
}

export async function completeUpload(uploadId: string, fileSize: number) {
  const existing = await importQueue().getJob(uploadId);
  if (existing) return { jobId: existing.id, uploadId };
  const session = await getUploadSession(uploadId);
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return null;

  const object = await s3Client
    .send(new HeadObjectCommand({ Bucket: bucketName, Key: session.s3Key }))
    .catch((error: unknown) => {
      if (
        (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404
      ) {
        return null;
      }
      throw error;
    });
  if (!object || object.ContentLength !== fileSize || fileSize > maxUploadBytes) return null;
  const job = await importQueue().add(
    "import-file",
    {
      ...session,
      fileSize,
      etag: object.ETag,
      versionId: object.VersionId,
    },
    {
      jobId: uploadId,
      removeOnComplete: { age: progressWindow },
      removeOnFail: { age: progressWindow },
    },
  );
  return { jobId: job.id, uploadId };
}

export async function getUploadProgress(uploadId: string) {
  const job = await importQueue().getJob(uploadId);
  if (!job) return { status: "pending", progress: 0 };
  const state = await job.getState();
  return {
    status: state === "waiting" ? "queued" : state,
    progress: job.progress,
    fileSize: job.data.fileSize,
    ...(state === "completed" ? { result: job.returnvalue } : {}),
  };
}
