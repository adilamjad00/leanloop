import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuid } from "uuid";

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const bucketName = process.env.S3_BUCKET || "leanloop-payloads";
const urlExpirationSeconds = 3600; // 1 hour

export interface UploadSession {
  uploadId: string;
  projectId: string;
  s3Key: string;
  uploadUrl: string;
  expiresAt: Date;
  fileSize?: number;
  uploadedAt?: Date;
  status: "pending" | "completed" | "failed";
}

const activeUploads = new Map<string, UploadSession>();

export async function createUploadSession(projectId: string): Promise<UploadSession> {
  const uploadId = uuid();
  const s3Key = `uploads/${projectId}/${uploadId}/traces.jsonl`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: urlExpirationSeconds,
  });

  const session: UploadSession = {
    uploadId,
    projectId,
    s3Key,
    uploadUrl,
    expiresAt: new Date(Date.now() + urlExpirationSeconds * 1000),
    status: "pending",
  };

  activeUploads.set(uploadId, session);

  return session;
}

export async function completeUpload(uploadId: string, fileSize: number): Promise<UploadSession> {
  const session = activeUploads.get(uploadId);
  if (!session) {
    throw new Error("Upload session not found");
  }

  session.status = "completed";
  session.fileSize = fileSize;
  session.uploadedAt = new Date();

  activeUploads.set(uploadId, session);

  return session;
}

export async function getUploadSession(uploadId: string): Promise<UploadSession | null> {
  return activeUploads.get(uploadId) || null;
}

export async function streamJsonlFromS3(
  s3Key: string,
  onLine: (line: string) => Promise<void>,
): Promise<{ lineCount: number; bytesProcessed: number }> {
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
  });

  const response = await s3Client.send(command);
  const body = response.Body;

  if (!body) {
    throw new Error("Failed to read file from S3");
  }

  let lineCount = 0;
  let bytesProcessed = 0;
  let buffer = "";

  // Convert stream to async iterator
  const stream = body && typeof body === "object" ? (body as AsyncIterable<Uint8Array>) : null;

  if (!stream) {
    throw new Error("Stream is not async iterable");
  }

  for await (const chunk of stream) {
    buffer += Buffer.from(chunk).toString("utf-8");
    bytesProcessed += chunk.length;

    // Process complete lines
    const lines = buffer.split("\n");
    buffer = lines[lines.length - 1] || "";

    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i]?.trim();
      if (line) {
        await onLine(line);
        lineCount++;
      }
    }
  }

  // Process remaining buffer
  if (buffer.trim()) {
    await onLine(buffer.trim());
    lineCount++;
  }

  return { lineCount, bytesProcessed };
}

export function getUploadProgress(uploadId: string): number {
  const session = activeUploads.get(uploadId);
  if (!session || !session.fileSize) {
    return 0;
  }

  // In production, track actual bytes uploaded via CloudWatch or custom metrics
  return session.status === "completed" ? 100 : 0;
}
