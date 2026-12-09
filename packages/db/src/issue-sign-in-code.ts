import { createHash, randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { closeDb, getDb, schema } from "./client";

async function issueCode() {
  const [email, slug] = process.argv.slice(2);
  if (!email || !slug) throw new Error("Provide the member email and workspace slug");

  const db = getDb();
  const [member] = await db
    .select({ userId: schema.users.id, workspaceId: schema.workspaces.id })
    .from(schema.members)
    .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
    .innerJoin(schema.organizations, eq(schema.members.organizationId, schema.organizations.id))
    .innerJoin(schema.workspaces, eq(schema.organizations.id, schema.workspaces.id))
    .where(
      and(eq(schema.users.email, email.trim().toLowerCase()), eq(schema.organizations.slug, slug)),
    )
    .limit(1);
  if (!member) throw new Error("No matching workspace member");

  const code = randomBytes(32).toString("hex");
  const digest = createHash("sha256").update(code).digest("hex");
  await db.insert(schema.verifications).values({
    id: `leanloop-sign-in:${digest}`,
    identifier: `leanloop-sign-in:${member.workspaceId}`,
    value: member.userId,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  });
  console.log(code);
}

issueCode()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not issue a sign-in code");
    process.exitCode = 1;
  })
  .finally(closeDb);
