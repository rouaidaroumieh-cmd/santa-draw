import { handlePipLeaderboard } from "@/server/pip-leaderboard/handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    (await handlePipLeaderboard(request, `/api/runs/${id}`)) ??
    Response.json({ error: "Not found." }, { status: 404 })
  );
}