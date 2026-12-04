import { isAdminRequest } from "@/server/auth";
import { getClientCampaignPayload } from "@/server/campaign";
import { handle, json } from "@/server/http";

export const dynamic = "force-dynamic";

/** The public campaign state, plus whether the caller is the logged-in organiser. */
export const GET = handle(async () => {
  const isAdmin = await isAdminRequest();
  const { state, organiserSchedule } = await getClientCampaignPayload(isAdmin);
  return json({ ok: true, state, isAdmin, organiserSchedule });
});
