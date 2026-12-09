import {
  DeleteObjectsCommand,
  ListObjectVersionsCommand,
  type ObjectIdentifier,
  S3Client,
} from "@aws-sdk/client-s3";

const bucket = process.env.S3_BUCKET;
const endpoint = process.env.S3_ENDPOINT;
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
const client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint,
  forcePathStyle: Boolean(endpoint),
  credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
});

async function eraseVersions(prefix: string, key?: string) {
  if (!bucket) throw new Error("S3_BUCKET is required to remove stored payloads");
  let keyMarker: string | undefined;
  let versionIdMarker: string | undefined;
  do {
    const page = await client.send(
      new ListObjectVersionsCommand({
        Bucket: bucket,
        Prefix: prefix,
        KeyMarker: keyMarker,
        VersionIdMarker: versionIdMarker,
      }),
    );
    const objects: ObjectIdentifier[] = [...(page.Versions ?? []), ...(page.DeleteMarkers ?? [])]
      .filter((object) => object.Key && (key ? object.Key === key : object.Key.startsWith(prefix)))
      .map(({ Key, VersionId }) => ({ Key, VersionId }));
    if (objects.length) {
      const result = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: objects, Quiet: true },
        }),
      );
      if (result.Errors?.length) throw new Error("Object storage reported an incomplete purge");
    }
    if (!page.IsTruncated) break;
    if (
      !page.NextKeyMarker ||
      (page.NextKeyMarker === keyMarker && page.NextVersionIdMarker === versionIdMarker)
    ) {
      throw new Error("Could not advance object storage pagination");
    }
    keyMarker = page.NextKeyMarker;
    versionIdMarker = page.NextVersionIdMarker;
  } while (keyMarker);
}

export async function deleteTracePayloads(keys: string[]) {
  for (const key of keys) await eraseVersions(key, key);
}

export async function deleteProjectObjects(projectId: string, hasPayloads: boolean) {
  // Local hash-only deployments have no configured object bucket.
  if (!bucket) {
    if (hasPayloads) throw new Error("S3_BUCKET is required to purge stored project payloads");
    return;
  }
  for (const prefix of ["payloads/", "uploads/", "replays/"]) {
    await eraseVersions(`${prefix + projectId}/`);
  }
}
