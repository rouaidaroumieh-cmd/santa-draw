import { loadSantaGuessPublicResults } from "@/server/fun-lab";
import { handle, json } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const results = await loadSantaGuessPublicResults();
  return json({ ok: true, results });
});