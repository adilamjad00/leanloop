import { DashboardShell } from "@/components/dashboard-shell";
import { getFindings, getProjects, getUsageSummary, getWorkspaceContext } from "@/lib/data";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const workspace = await getWorkspaceContext();

  if (!workspace) redirect("/auth");

  const [allFindings, usage, projects] = await Promise.all([
    getFindings(workspace.workspaceId),
    getUsageSummary(workspace.workspaceId, workspace.spanQuotaMonthly),
    getProjects(workspace.workspaceId),
  ]);
  const openFindings = allFindings.filter(
    (finding) => finding.status === "open" || finding.status === "accepted",
  );

  return (
    <DashboardShell
      workspaceName={workspace.workspaceName}
      plan={workspace.plan}
      findingsCount={openFindings.length}
      projectCount={projects.length}
      spanCount={usage.spanCount}
      spanQuota={workspace.spanQuotaMonthly}
    >
      {children}
    </DashboardShell>
  );
}
