import {
  publicFestiveHomeQuote,
  publicQuotesForDate,
  publicRiddleForDate,
  publicSurpriseForDate,
  resolveEngagementToday,
} from "@/server/daily-engagement";
import { handle, json } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const today = await resolveEngagementToday();
  const riddle = publicRiddleForDate(today);
  const quotes = publicQuotesForDate(today);
  const surprise = publicSurpriseForDate(today);

  return json({
    ok: true,
    today,
    riddle,
    quotes,
    surprise,
    festiveQuote: publicFestiveHomeQuote(today),
  });
});