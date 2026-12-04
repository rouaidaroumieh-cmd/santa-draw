import { getOrganiserSchedule } from "@/server/campaign";
import { errorResponse, handle, json, requireAdmin } from "@/server/http";

export const dynamic = "force-dynamic";

/** Organiser-only: every draw day with participant ids (names on the client). */
export const GET = handle(async () => {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const schedule = await getOrganiserSchedule();
    return json({ ok: true, schedule });
  } catch {
    return errorResponse("Could not load the draw schedule.", 500);
  }
});