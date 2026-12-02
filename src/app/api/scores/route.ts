import { handlePipLeaderboard } from "@/server/pip-leaderboard/handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  return (await handlePipLeaderboard(request, "/api/scores")) ?? Response.json({ error: "Not found." }, { status: 404 });
}