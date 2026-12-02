import { errorResponse, handle, json, readJsonBody } from "@/server/http";
import { getFunLabSessionName } from "@/server/fun-lab-auth";
import { toggleWishReaction } from "@/server/wishes";

export const dynamic = "force-dynamic";

/** Toggle an emoji reaction on a wish (Fun Lab PIN session required). */
export const POST = handle(async (request: Request) => {
  const sessionName = await getFunLabSessionName();
  if (!sessionName) return errorResponse("Unlock with your PIN to react to wishes.", 401);

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Please send JSON.", 400);

  const result = await toggleWishReaction(body.wishId, sessionName, body.emoji);
  return result.ok
    ? json({ ok: true, reactions: result.reactions })
    : errorResponse(result.error, result.status);
});