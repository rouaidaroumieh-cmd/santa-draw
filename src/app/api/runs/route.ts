import { handlePipLeaderboard } from "@/server/pip-leaderboard/handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  return (await handlePipLeaderboard(request, "/api/runs")) ?? Response.json({ error: "Not found." }, { status: 404 });
}