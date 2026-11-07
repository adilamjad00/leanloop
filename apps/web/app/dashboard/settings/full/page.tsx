"use client";

import { useState } from "react";
import { Settings, Lock, Users, Zap, RotateCw } from "lucide-react";

type SettingsTab = "project" | "api-keys" | "providers" | "team";

interface ProjectSettings {
  name: string;
  description: string;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  created: string;
  lastUsed: string;
}

interface Provider {
  id: string;
  name: string;
  type: string;
  configured: boolean;
}

interface TeamMember {
  id: string;
  email: string;
  role: "owner" | "admin" | "member";
  joined: string;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("project");
  const [projectSettings, setProjectSettings] = useState<ProjectSettings>({
    name: "My AI Project",
    description: "Production agent pipeline",
  });

  const apiKeys: ApiKey[] = [
    {
      id: "key-1",
      name: "Production API Key",
      key: "sk_live_••••••••••••••••••••••••",
      created: "2026-11-01",
      lastUsed: "2 hours ago",
    },
    {
      id: "key-2",
      name: "Development Key",
      key: "sk_test_••••••••••••••••••••••••",
      created: "2026-10-15",
      lastUsed: "1 day ago",
    },
  ];

  const providers: Provider[] = [
    { id: "openai", name: "OpenAI", type: "LLM", configured: true },
    { id: "anthropic", name: "Anthropic", type: "LLM", configured: false },
    { id: "datadog", name: "Datadog", type: "Monitoring", configured: false },
    { id: "slack", name: "Slack", type: "Notifications", configured: false },
  ];

  const teamMembers: TeamMember[] = [
    { id: "user-1", email: "you@example.com", role: "owner", joined: "2026-10-01" },
    { id: "user-2", email: "teammate@example.com", role: "admin", joined: "2026-10-15" },
    { id: "user-3", email: "analyst@example.com", role: "member", joined: "2026-11-01" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Project Settings</h1>
        <p className="mt-2 text-muted-foreground">Manage your project configuration and integrations</p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-border">
        <div className="flex gap-8">
          {(["project", "api-keys", "providers", "team"] as SettingsTab[]).map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 px-1 font-medium text-sm border-b-2 transition-colors ${
                  activeTab === tab
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "project" && <span className="flex items-center gap-2"><Settings size={16} /> Project</span>}
                {tab === "api-keys" && <span className="flex items-center gap-2"><Lock size={16} /> API Keys</span>}
                {tab === "providers" && <span className="flex items-center gap-2"><Zap size={16} /> Providers</span>}
                {tab === "team" && <span className="flex items-center gap-2"><Users size={16} /> Team</span>}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Project Settings Tab */}
      {activeTab === "project" && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Project Name</label>
            <input
              type="text"
              value={projectSettings.name}
              onChange={(e) => setProjectSettings({ ...projectSettings, name: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Description</label>
            <textarea
              value={projectSettings.description}
              onChange={(e) =>
                setProjectSettings({ ...projectSettings, description: e.target.value })
              }
              rows={4}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="pt-4 border-t border-border">
            <h3 className="font-semibold text-foreground mb-4">Danger Zone</h3>
            <button className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900">
              Delete Project
            </button>
          </div>

          <div className="flex justify-end">
            <button className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90">
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* API Keys Tab */}
      {activeTab === "api-keys" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-foreground">API Keys</h2>
            <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Create New Key
            </button>
          </div>

          <div className="space-y-3">
            {apiKeys.map((key) => (
              <div key={key.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{key.name}</h3>
                    <p className="mt-1 font-mono text-sm text-muted-foreground">{key.key}</p>
                    <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                      <span>Created: {key.created}</span>
                      <span>Last used: {key.lastUsed}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-3 py-1 text-sm rounded-lg border border-border hover:bg-muted">
                      Rotate
                    </button>
                    <button className="px-3 py-1 text-sm rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950">
                      Revoke
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Providers Tab */}
      {activeTab === "providers" && (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Connect your LLM providers and monitoring services to enable enhanced features
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {providers.map((provider) => (
              <div
                key={provider.id}
                className="rounded-lg border border-border bg-card p-4 flex items-center justify-between"
              >
                <div>
                  <h3 className="font-medium text-foreground">{provider.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{provider.type}</p>
                </div>
                {provider.configured ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                      ✓ Connected
                    </span>
                    <button className="text-sm text-muted-foreground hover:text-foreground">⋮</button>
                  </div>
                ) : (
                  <button className="rounded-lg bg-primary px-3 py-1 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                    Connect
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team Tab */}
      {activeTab === "team" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-foreground">Team Members</h2>
            <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Invite Member
            </button>
          </div>

          <div className="space-y-3">
            {teamMembers.map((member) => (
              <div key={member.id} className="rounded-lg border border-border bg-card p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-foreground">{member.email}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {member.role === "owner" ? "Project Owner" : member.role === "admin" ? "Administrator" : "Member"} • Joined{" "}
                    {member.joined}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    defaultValue={member.role}
                    disabled={member.role === "owner"}
                    className="text-sm rounded-lg border border-border bg-background px-2 py-1 text-foreground disabled:opacity-50"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  {member.role !== "owner" && (
                    <button className="px-3 py-1 text-sm rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950">
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
