"use client";

import { createApiKey, listApiKeys } from "@/app/actions/api-keys";
import { createProject, listProjects } from "@/app/actions/projects";
import { useSession } from "@/lib/auth-client";
import { useState } from "react";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<"projects" | "keys">("projects");
  const [projectName, setProjectName] = useState("");
  const [projects, setProjects] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    // TODO: Get workspaceId from session
    // const result = await createProject(workspaceId, {
    //   name: projectName,
    //   slug: projectName.toLowerCase().replace(/\s+/g, "-"),
    // });

    setProjectName("");
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    // TODO: Get workspaceId and projectId from session/context
    // const result = await createApiKey(workspaceId, {
    //   name: "My API Key",
    //   scopes: ["ingest"],
    // });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Tabs */}
        <div className="flex border-b border-border mb-8">
          <button
            onClick={() => setTab("projects")}
            className={`px-4 py-2 font-medium border-b-2 ${
              tab === "projects"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Projects
          </button>
          <button
            onClick={() => setTab("keys")}
            className={`px-4 py-2 font-medium border-b-2 ${
              tab === "keys"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            API Keys
          </button>
        </div>

        {tab === "projects" && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Create Project</h2>
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label
                    htmlFor="project-name"
                    className="block text-sm font-medium text-foreground mb-2"
                  >
                    Project Name
                  </label>
                  <input
                    id="project-name"
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="My AI Agent"
                    className="w-full rounded-md border border-input bg-background px-4 py-2 text-sm placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Create Project
                </button>
              </form>
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Your Projects</h2>
              {projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">No projects yet</p>
              ) : (
                <div className="space-y-2">
                  {projects.map((project) => (
                    <div key={project.id} className="rounded-lg border border-border bg-card p-4">
                      <p className="font-medium text-foreground">{project.name}</p>
                      <p className="text-xs text-muted-foreground">{project.slug}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "keys" && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Create API Key</h2>
              <button
                onClick={handleCreateApiKey}
                className="rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Generate New Key
              </button>
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Your API Keys</h2>
              {apiKeys.length === 0 ? (
                <p className="text-sm text-muted-foreground">No API keys yet</p>
              ) : (
                <div className="space-y-2">
                  {apiKeys.map((key) => (
                    <div
                      key={key.id}
                      className="rounded-lg border border-border bg-card p-4 flex justify-between items-start"
                    >
                      <div>
                        <p className="font-medium text-foreground">{key.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          ll_live_{key.prefix}...
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          Last used: {key.lastUsedAt || "Never"}
                        </p>
                        {key.revokedAt && <p className="text-xs text-destructive">Revoked</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
