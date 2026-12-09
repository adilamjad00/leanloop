"use client";

import {
  type KeyActionState,
  type ProjectActionState,
  createApiKeyAction,
  createProjectAction,
} from "@/app/actions/workspace";
import { CopyButton } from "@/components/copy-button";
import { KeyRound, Loader2, Plus } from "lucide-react";
import { useActionState } from "react";

export function ProjectForm() {
  const [state, formAction, pending] = useActionState<ProjectActionState, FormData>(
    createProjectAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          name="name"
          required
          minLength={2}
          placeholder="Project name, e.g. Checkout agent"
          className="input"
          aria-label="Project name"
        />
        <input
          name="slug"
          placeholder="Slug (optional)"
          className="input font-mono text-[12px]"
          aria-label="Project slug"
        />
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5" />
          )}
          Create
        </button>
      </div>
      {state && !state.ok && (
        <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-[11.5px] text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-md border border-emerald/30 bg-emerald-soft px-3 py-2 text-[11.5px] text-emerald">
          Created “{state.projectName}”. It now appears in the project list.
        </p>
      )}
    </form>
  );
}

export function ApiKeyForm({ projects }: { projects: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState<KeyActionState, FormData>(
    createApiKeyAction,
    null,
  );

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="name"
            placeholder="Key name, e.g. Production ingest"
            className="input"
            aria-label="Key name"
          />
          <select name="projectId" className="input" aria-label="Project">
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            Generate
          </button>
        </div>

        <div className="flex items-center gap-4 text-[11.5px] text-muted-foreground">
          <span className="text-subtle">Scopes</span>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              name="scopes"
              value="ingest"
              defaultChecked
              className="accent-[#584CB4]"
            />
            ingest
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="scopes" value="read" className="accent-[#584CB4]" />
            read
          </label>
        </div>

        {state && !state.ok && (
          <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-[11.5px] text-danger">
            {state.error}
          </p>
        )}
      </form>

      {state?.ok && (
        <div className="rounded-lg border border-emerald/30 bg-emerald-soft p-3.5">
          <p className="text-[12px] font-medium text-emerald">
            {state.keyName} created — copy it now, it is shown once.
          </p>
          <div className="mt-2 flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-foreground">
              {state.fullKey}
            </code>
            <CopyButton value={state.fullKey} label="Copy key" />
          </div>
        </div>
      )}
    </div>
  );
}
