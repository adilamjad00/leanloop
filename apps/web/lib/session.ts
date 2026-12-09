import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getDb, members, sessions, verifications } from "@leanloop/db";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";

export const sessionCookie = "leanloop_session";
export const sessionLifetimeSeconds = 8 * 60 * 60;
const signInPrefix = "leanloop-sign-in:";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function redeemSignInCode(code: string) {
  if (!/^[a-f0-9]{64}$/.test(code)) return null;
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + sessionLifetimeSeconds * 1000);

  return getDb().transaction(async (tx) => {
    const [verification] = await tx
      .delete(verifications)
      .where(
        and(
          eq(verifications.id, signInPrefix + digest(code)),
          gt(verifications.expiresAt, new Date()),
        ),
      )
      .returning({ userId: verifications.value, identifier: verifications.identifier });
    if (!verification?.identifier.startsWith(signInPrefix)) return null;
    const workspaceId = verification.identifier.slice(signInPrefix.length);
    const [membership] = await tx
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.userId, verification.userId), eq(members.organizationId, workspaceId)))
      .limit(1);
    if (!membership) return null;

    await tx.insert(sessions).values({
      id: `${workspaceId}:${randomUUID()}`,
      userId: verification.userId,
      token: digest(token),
      expiresAt,
    });
    return token;
  });
}

export const getWorkspaceSession = cache(async () => {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [session] = await getDb()
    .select({ userId: sessions.userId, id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.token, digest(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!session) return null;
  const [workspaceId] = session.id.split(":");
  if (!workspaceId || !session.id.includes(":")) return null;
  return { userId: session.userId, workspaceId };
});

export async function revokeSession(token: string | undefined) {
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await getDb()
      .delete(sessions)
      .where(eq(sessions.token, digest(token)));
  }
}
