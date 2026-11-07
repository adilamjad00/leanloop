"use client";

import { useEffect, useState } from "react";
import { useSession, authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const { data: session, isPending } = useSession();
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<any>(null);

  useEffect(() => {
    if (session?.user) {
      // TODO: Fetch user's workspaces from database
      // For now, show placeholder
      loadWorkspaces();
    }
  }, [session?.user]);

  const loadWorkspaces = async () => {
    // TODO: Fetch from /api/workspaces
    console.log("Loading workspaces...");
  };

  if (isPending) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!session) {
    return <div className="flex items-center justify-center min-h-screen">Not authenticated</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <h1 className="text-2xl font-bold text-foreground">LeanLoop</h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">{session.user.email}</div>
            <button
              onClick={() => authClient.signOut()}
              className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-90"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">Welcome, {session.user.name}!</h2>
            <p className="text-muted-foreground">
              Get started by creating a project or selecting an existing workspace.
            </p>
          </div>

          {/* Empty State */}
          <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card p-12 text-center">
            <h3 className="text-lg font-medium text-foreground mb-2">No projects yet</h3>
            <p className="text-muted-foreground mb-6">
              Create your first project to start tracking waste in your AI agents.
            </p>
            <button className="rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Create Project
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
