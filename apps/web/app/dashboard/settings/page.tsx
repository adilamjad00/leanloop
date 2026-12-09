import { revokeApiKeyAction } from "@/app/actions/workspace";
import { CopyButton } from "@/components/copy-button";
import { ApiKeyForm, ProjectForm } from "@/components/settings-panels";
import { Badge, Card, EmptyState, Meter } from "@/components/ui";
import { getApiKeys, getProjects, getUsageSummary, getWorkspaceContext } from "@/lib/data";
import { formatNumber, formatRelative, planLabel } from "@/lib/format";
import {
  Blocks,
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const INGEST_SNIPPET = `curl -X POST http://localhost:3001/v1/ingest \\
  -H "Authorization: Bearer $LEANLOOP_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "traceId": "run_01",
    "taskType": "support_triage",
    "outcome": "success",
    "spans": [{
      "spanId": "s1",
      "name": "gpt-4o-mini completion",
      "kind": "llm",
      "model": "gpt-4o-mini",
      "inputTokens": 1840,
      "outputTokens": 220,
      "costUsd": 0.0041,
      "startTime": "2026-11-10T09:00:00Z",
      "endTime": "2026-11-10T09:00:02Z"
    }]
  }'`;

export default async function SettingsPage() {
  const workspace = await getWorkspaceContext();
  if (!workspace) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<Database className="h-7 w-7" />}
          title="No workspace configured"
          description="Run the migrations and demo seed, or create a workspace, then return here to generate API keys."
          action={
            <Link href="/docs/quickstart" className="btn-primary">
              Read the quickstart
            </Link>
          }
        />
      </Card>
    );
  }

  const [projects, keys, usage] = await Promise.all([
    getProjects(workspace.workspaceId),
    getApiKeys(workspace.workspaceId),
    getUsageSummary(workspace.workspaceId, workspace.spanQuotaMonthly),
  ]);

  const activeKeys = keys.filter((key) => !key.revokedAt);
  const usagePercent = (usage.spanCount / Math.max(usage.quota, 1)) * 100;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Admin</p>
          <h1 className="display-lg mt-1.5">Workspace settings</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Projects, credentials and ingestion for {workspace.workspaceName}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand">
            <CheckCircle2 className="h-3 w-3" /> {planLabel(workspace.plan)} plan
          </Badge>
          <span className="chip">
            <Blocks className="h-3 w-3" /> {projects.length} projects
          </span>
        </div>
      </header>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">Workspace</h2>
            <p className="mt-1 text-[12px] text-subtle">Identifiers used by the API and the SDK.</p>
          </div>
          <Badge>{workspace.slug}</Badge>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-line/70 bg-surface px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-[0.1em] text-subtle">Workspace ID</p>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-muted-foreground">
                {workspace.workspaceId}
              </code>
              <CopyButton value={workspace.workspaceId} />
            </div>
          </div>
          <div className="rounded-lg border border-line/70 bg-surface px-3.5 py-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.1em] text-subtle">Span usage</p>
              <p className="text-[10.5px] tabular-nums text-muted-foreground">
                {formatNumber(usage.spanCount)} / {formatNumber(usage.quota)}
              </p>
            </div>
            <div className="mt-2.5">
              <Meter value={usagePercent} tone={usagePercent > 85 ? "amber" : "brand"} />
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">Projects</h2>
            <p className="mt-1 text-[12px] text-subtle">
              Each project has its own ingest key, retention and detector configuration.
            </p>
          </div>
        </div>

        <div className="mt-4">
          <ProjectForm />
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-line/70">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line/60 bg-surface/60 text-[10px] uppercase tracking-[0.08em] text-subtle">
                <th className="px-4 py-2 font-medium">Project</th>
                <th className="px-3 py-2 font-medium">Payload</th>
                <th className="px-3 py-2 font-medium">Created</th>
                <th className="px-4 py-2 text-right font-medium">ID</th>
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[12px] text-subtle">
                    No projects yet. Create one above.
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-b border-line/40 text-[12px] last:border-0"
                  >
                    <td className="px-4 py-3">
                      <p className="text-foreground">{project.name}</p>
                      <p className="font-mono text-[10.5px] text-subtle">{project.slug}</p>
                    </td>
                    <td className="px-3 py-3">
                      <Badge>{project.payloadMode}</Badge>
                    </td>
                    <td className="px-3 py-3 text-subtle">
                      {project.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1.5">
                        <code className="font-mono text-[10.5px] text-subtle">
                          {project.id.slice(0, 8)}…
                        </code>
                        <CopyButton value={project.id} />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">API keys</h2>
            <p className="mt-1 text-[12px] text-subtle">
              Only a hash is stored. The full key is shown once at creation.
            </p>
          </div>
          <span className="chip">
            <KeyRound className="h-3 w-3" /> {activeKeys.length} active
          </span>
        </div>

        <div className="mt-4">
          <ApiKeyForm
            projects={projects.map((project) => ({ id: project.id, name: project.name }))}
          />
        </div>

        <div className="mt-4 divide-y divide-line/50 overflow-hidden rounded-lg border border-line/70">
          {keys.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-subtle">No API keys yet.</p>
          ) : (
            keys.map((key) => {
              const project = projects.find((item) => item.id === key.projectId);
              return (
                <div key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[12.5px] text-foreground">{key.name}</p>
                      {key.revokedAt ? (
                        <Badge tone="danger">revoked</Badge>
                      ) : (
                        <Badge tone="emerald">active</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[10.5px] text-subtle">
                      ll_live_{key.prefix}•••• · {project?.name ?? "all projects"} ·{" "}
                      {(key.scopes ?? []).join(", ") || "ingest"}
                    </p>
                  </div>
                  <p className="text-[10.5px] text-subtle">
                    {key.lastUsedAt ? `used ${formatRelative(key.lastUsedAt)}` : "never used"}
                  </p>
                  {!key.revokedAt && (
                    <form action={revokeApiKeyAction}>
                      <input type="hidden" name="id" value={key.id} />
                      <button
                        type="submit"
                        className="rounded-md border border-line bg-elevated px-2 py-1 text-[10.5px] font-medium text-muted-foreground hover:border-danger/40 hover:text-danger"
                      >
                        Revoke
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-brand-200" />
              <h2 className="text-[14px] font-semibold text-foreground">Send a trace</h2>
            </div>
            <CopyButton value={INGEST_SNIPPET} label="Copy" />
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-line/70 bg-[#0C0C0E] p-3.5 text-[11px] leading-relaxed text-[#B9B1E9]">
            <code>{INGEST_SNIPPET}</code>
          </pre>
          <div className="mt-3 flex items-center justify-between text-[11px] text-subtle">
            <span>Local API · port 3001</span>
            <Link
              href="/docs/quickstart"
              className="inline-flex items-center gap-1 text-brand-200 hover:text-brand-100"
            >
              Full quickstart <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber" />
            <h2 className="text-[14px] font-semibold text-foreground">Before production</h2>
          </div>
          <ul className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-muted-foreground">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
              Authentication is bypassed in local development. Enable sign-in and scope actions to
              the signed-in member before exposing this deployment.
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
              Set `API_KEY_PEPPER` to a long random value and keep it out of source control.
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
              Point `DATABASE_URL` at a managed Postgres instance with backups.
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
              Billing requires a Polar access token and the `/v1/billing/webhook` signing secret.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
