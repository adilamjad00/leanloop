import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuid } from "uuid";
import { compress, decompress } from "brotli";

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const bucketName = process.env.S3_BUCKET || "leanloop-payloads";

export async function uploadPayload(
  projectId: string,
  data: string,
): Promise<string> {
  const key = `payloads/${projectId}/${uuid()}.json.br`;

  const compressed = Buffer.from(compress(Buffer.from(data)));

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: compressed,
    ContentType: "application/json",
    ContentEncoding: "br",
    ServerSideEncryption: "AES256",
  });

  await s3Client.send(command);

  return key;
}

export async function downloadPayload(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  const response = await s3Client.send(command);
  const compressed = await response.Body?.transformToByteArray();

  if (!compressed) {
    throw new Error("Failed to download payload");
  }

  const decompressed = decompress(new Uint8Array(compressed));
  return Buffer.from(decompressed).toString("utf-8");
}

export function getPayloadPreview(payload: string, maxLength: number = 500): string {
  if (payload.length <= maxLength) {
    return payload;
  }
  return payload.slice(0, maxLength) + "...";
}
