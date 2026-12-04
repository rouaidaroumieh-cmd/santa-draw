/**
 * Lists planned names for draw days not yet locked in `draw_results`.
 * Usage (Neon URL from Vercel env): DATABASE_URL='postgresql://…' npx tsx scripts/print-upcoming-draws.mts
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { eq } from "drizzle-orm";
import { getDb } from "../src/db/index.ts";
import { campaigns, drawResults } from "../src/db/schema.ts";
import { formatDateLong } from "../src/lib/dates.ts";
import {
  lockedScheduleTailNeedsRepair,
  repairScheduleTail,
  syncSchedulePrefixFromResults,
} from "../src/lib/draw-engine.ts";

const [row] = await getDb().select().from(campaigns).where(eq(campaigns.id, "main"));
if (!row) {
  console.error("No campaign row (id=main).");
  process.exit(1);
}

const resultsRows = await getDb().select().from(drawResults).where(eq(drawResults.campaignId, "main"));
const results = Object.fromEntries(resultsRows.map((r) => [r.date, { participantIds: r.participantIds }]));
const cfg = row.config;
const ids = cfg.participants.map((p) => p.id);
const idToName = Object.fromEntries(cfg.participants.map((p) => [p.id, p.name]));
const aligned = syncSchedulePrefixFromResults(cfg.schedule, results);
const schedule = repairScheduleTail(ids, aligned, results) ?? aligned;
const revealed = new Set(Object.keys(results));

if (lockedScheduleTailNeedsRepair(cfg.schedule, results, ids)) {
  console.error("Note: stored schedule differed from rules; printed plan uses repaired tail.\n");
}

console.log("--- Already revealed ---");
for (const date of Object.keys(results).sort()) {
  const names = results[date]!.participantIds.map((id) => idToName[id] ?? id);
  console.log(`${date}  ${formatDateLong(date, "fr")}  →  ${names.join(", ")}`);
}

console.log("\n--- Upcoming (planned) ---");
for (const day of schedule.filter((d) => !revealed.has(d.date)).sort((a, b) => a.date.localeCompare(b.date))) {
  const names = day.participantIds.map((id) => idToName[id] ?? id);
  console.log(`${day.date}  ${formatDateLong(day.date, "fr")}  →  ${names.join(", ")}`);
}