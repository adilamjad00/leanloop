import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { closeDb, getDb, schema } from "./client";

async function provisionPilot() {
  const [name, slug, rawEmail, projectName, projectSlug] = process.argv
    .slice(2)
    .map((arg) => arg.trim());
  const email = rawEmail?.toLowerCase();
  const validSlug = /^[a-z0-9][a-z0-9-]{0,49}$/;
  if (
    !name ||
    !slug ||
    !validSlug.test(slug) ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !projectName ||
    !projectSlug ||
    !validSlug.test(projectSlug)
  ) {
    throw new Error(
      "Provide workspace name, workspace slug, member email, project name, and project slug",
    );
  }

  const result = await getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.organizations)
      .values({ id: randomUUID(), name, slug })
      .onConflictDoNothing({ target: schema.organizations.slug })
      .returning({ id: schema.organizations.id });
    const [organization] = await tx
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, slug))
      .for("no key update");
    if (!organization || organization.name !== name) {
      throw new Error("The workspace slug is already used by another organization");
    }

    const [existingUser] = await tx
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (!created) {
      if (!existingUser) throw new Error("Existing workspace is not owned by this member");
      const [owner] = await tx
        .select({ id: schema.members.id })
        .from(schema.members)
        .where(
          and(
            eq(schema.members.organizationId, organization.id),
            eq(schema.members.userId, existingUser.id),
            eq(schema.members.role, "owner"),
          ),
        )
        .limit(1);
      if (!owner) throw new Error("Existing workspace is not owned by this member");
    }

    await tx.insert(schema.workspaces).values({ id: organization.id }).onConflictDoNothing();
    if (created) {
      await tx
        .insert(schema.users)
        .values({ id: randomUUID(), email })
        .onConflictDoNothing({ target: schema.users.email });
      const [user] = await tx
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);
      if (!user) throw new Error("Could not resolve the pilot member");
      await tx.insert(schema.members).values({
        id: randomUUID(),
        organizationId: organization.id,
        userId: user.id,
        role: "owner",
      });
    }

    const [existingProject] = await tx
      .select()
      .from(schema.projects)
      .where(
        and(
          eq(schema.projects.workspaceId, organization.id),
          eq(schema.projects.slug, projectSlug),
        ),
      )
      .limit(1);
    if (existingProject && existingProject.name !== projectName) {
      throw new Error("The project slug is already in use in this workspace");
    }
    const project =
      existingProject ??
      (
        await tx
          .insert(schema.projects)
          .values({
            workspaceId: organization.id,
            name: projectName,
            slug: projectSlug,
            payloadMode: "hash_only",
          })
          .returning()
      )[0];
    if (!project) throw new Error("Could not provision the project");

    return {
      workspaceId: organization.id,
      workspaceSlug: slug,
      projectId: project.id,
      projectSlug,
      ownerEmail: email,
    };
  });

  console.log(JSON.stringify(result, null, 2));
}

provisionPilot()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not provision the pilot");
    process.exitCode = 1;
  })
  .finally(closeDb);
