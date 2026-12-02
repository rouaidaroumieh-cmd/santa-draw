"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyQuotes } from "@/lib/daily-engagement-content";
import { formatDateLong } from "@/lib/dates";
import { useLang, useT } from "@/lib/language";
import { useFunLab } from "./FunLabContext";

/** Vote for the best of three festive quotes — one vote per day. */
export default function QuoteOfDayDemo() {
  const t = useT();
  const lang = useLang();
  const { state, vote } = useFunLab();
  const [quotes, setQuotes] = useState<DailyQuotes | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/daily-engagement", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { quotes?: DailyQuotes | null } | null) => {
        if (!cancelled) setQuotes(data?.quotes ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [state.today]);

  const counts = useMemo(() => {
    const map: Record<string, number> = Object.fromEntries(
      (quotes?.quotes ?? []).map((q) => [q.id, 0]),
    );
    for (const ballot of Object.values(state.quoteOfDay)) {
      if (ballot.date !== state.today) continue;
      if (ballot.quoteId in map) map[ballot.quoteId] += 1;
    }
    return map;
  }, [quotes, state.quoteOfDay, state.today]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const mine = state.mine.quoteOfDay;
  const locked = Boolean(mine && mine.date === state.today);
  const todayLabel = state.today ? formatDateLong(state.today, lang) : "";

  if (!quotes) {
    return (
      <p className="text-[0.9rem] text-[#6E6A5E]">
        {t("No quote poll is scheduled for today.")}
      </p>
    );
  }

  return (
    <div className="paper gold-frame flex flex-col gap-5 px-6 py-7" style={{ borderRadius: 2 }}>
      <div>
        <p className="label text-[#B08F4C]">{t("Quote of the day")}</p>
        <p className="mt-1 text-[0.8rem] text-[#6E6A5E]">{todayLabel}</p>
        <h3 className="mt-3 text-[1.1rem] leading-snug text-[#173D32]">{t(quotes.introKey)}</h3>
        <p className="mt-2 text-[0.85rem] text-[#6E6A5E]">
          {locked ? t("Your vote is locked.") : t("Pick the line that fits the team today — one vote only.")}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {quotes.quotes.map((q) => {
          const selected = mine?.quoteId === q.id;
          const count = counts[q.id] ?? 0;
          const pct = total === 0 ? 0 : Math.round((count / total) * 100);
          return (
            <button
              key={q.id}
              type="button"
              disabled={locked}
              onClick={() => void vote("quote-of-day", q.id)}
              className={
                selected
                  ? "relative overflow-hidden border border-[#173D32] bg-[rgba(23,61,50,0.08)] px-4 py-4 text-left"
                  : locked
                    ? "relative overflow-hidden border border-[rgba(23,61,50,0.15)] px-4 py-4 text-left opacity-55"
                    : "relative overflow-hidden border border-[rgba(23,61,50,0.25)] px-4 py-4 text-left transition-colors hover:border-[#B08F4C]"
              }
              style={{ borderRadius: 2 }}
            >
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 bg-[rgba(176,143,76,0.18)]"
                style={{ width: `${pct}%` }}
              />
              <span className="relative block">
                <span className="block font-display text-[1.05rem] italic leading-snug text-[#173D32]">
                  “{t(q.quoteKey)}”
                </span>
                <span className="mt-2 block text-[0.8rem] text-[#6E6A5E]">— {t(q.authorKey)}</span>
                <span className="label mt-2 block text-[#B08F4C]">
                  {count} · {pct}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}