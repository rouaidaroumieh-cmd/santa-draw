import { errorResponse, handle, json, readJsonBody } from "@/server/http";
import { toggleWishReaction } from "@/server/wishes";

export const dynamic = "force-dynamic";

/** Toggle an emoji reaction on a wish (participant name required). */
export const POST = handle(async (request: Request) => {
  const body = await readJsonBody(request);
  if (!body) return errorResponse("Please send JSON.", 400);

  const result = await toggleWishReaction(body.wishId, body.reactor, body.emoji);
  return result.ok
    ? json({ ok: true, reactions: result.reactions })
    : errorResponse(result.error, result.status);
});