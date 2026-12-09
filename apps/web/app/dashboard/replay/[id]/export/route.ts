import { getReplayExperiment, getWorkspaceContext } from "@/lib/data";
import { getReplayPatch } from "@/lib/replay-patch";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getWorkspaceContext();
  if (!workspace) return new Response(null, { status: 401 });
  const { id } = await params;
  const detail = await getReplayExperiment(workspace.workspaceId, id);
  if (!detail) return new Response(null, { status: 404 });
  const patch = getReplayPatch(detail);
  if (!patch)
    return new Response("Only passing, recorded comparisons can be exported.", { status: 409 });
  return new Response(patch, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="leanloop-replay-${detail.experiment.id}.md"`,
      "Cache-Control": "private, no-store",
    },
  });
}
