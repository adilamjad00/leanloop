import { createHash, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });

  try {
    console.log("🌱 Seeding database...");

    // Create demo workspace
    const workspaceId = crypto.randomUUID();
    const [workspace] = await db
      .insert(schema.organizations)
      .values({
        id: workspaceId,
        name: "Demo Workspace",
        slug: `demo-workspace-${Date.now()}`,
      })
      .returning();

    if (!workspace) throw new Error("Failed to create workspace");

    await db.insert(schema.workspaces).values({
      id: workspace.id,
      plan: "free",
      spanQuotaMonthly: 100000,
    });

    console.log("✓ Created workspace:", workspace.name);

    // Create demo project
    const [project] = await db
      .insert(schema.projects)
      .values({
        workspaceId: workspace.id,
        name: "Demo Project",
        slug: `demo-project-${Date.now()}`,
        payloadMode: "truncated",
        idleWindowSec: 60,
      })
      .returning();

    if (!project) throw new Error("Failed to create project");

    console.log("✓ Created project:", project.name);

    // Generate API key
    const keyBytes = randomBytes(32);
    const keyString = keyBytes.toString("hex");
    const keyHash = createHash("sha256")
      .update(keyString + pepper)
      .digest("hex");
    const prefix = keyString.slice(0, 12);

    const [apiKey] = await db
      .insert(schema.apiKeys)
      .values({
        workspaceId: workspace.id,
        projectId: project.id,
        name: "Demo API Key",
        prefix,
        keyHash,
        scopes: ["ingest", "read"],
      })
      .returning();

    if (!apiKey) throw new Error("Failed to create API key");

    console.log("✓ Created API key:", apiKey.name);
    console.log("\n📋 Demo Credentials:");
    console.log("━".repeat(50));
    console.log(`Workspace ID: ${workspace.id}`);
    console.log(`Project ID: ${project.id}`);
    console.log("API Key (save this, shown only once):");
    console.log(`${keyString}`);
    console.log("━".repeat(50));
    console.log("\n✨ Seed complete!");
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
