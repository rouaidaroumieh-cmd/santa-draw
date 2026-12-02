"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Overline } from "@/components/Chrome";
import EngagementInstructions from "@/components/EngagementInstructions";
import type { DailyQuotes, DailyRiddle } from "@/lib/daily-engagement-content";
import { formatDateLong } from "@/lib/dates";
import type { FunLabPublicResults } from "@/lib/fun-lab-games";
import { useLang, useT } from "@/lib/language";

type EngagementPayload = {
  today: string;
  riddle: DailyRiddle | null;
  quotes: DailyQuotes | null;
};

/** Home widgets for the daily riddle, quote vote, and calendar surprise link. */
export default function DailyEngagementPreview() {
  const t = useT();
  const lang = useLang();
  const [payload, setPayload] = useState<EngagementPayload | null>(null);
  const [results, setResults] = useState<FunLabPublicResults | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void Promise.all([
        fetch("/api/daily-engagement", { cache: "no-store" }).then((res) =>
          res.ok ? (res.json() as Promise<EngagementPayload>) : null,
        ),
        fetch(`/api/fun-lab/results?t=${Date.now()}`, { cache: "no-store" }).then((res) =>
          res.ok ? (res.json() as Promise<{ results: FunLabPublicResults }>) : null,
        ),
      ]).then(([engagement, lab]) => {
        if (cancelled) return;
        if (engagement) setPayload(engagement);
        if (lab?.results) setResults(lab.results);
      });
    };
    void load();
    const timer = setInterval(load, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (!payload?.riddle && !payload?.quotes) return null;

  const todayLabel = payload.today ? formatDateLong(payload.today, lang) : "";
  const riddleStats = results?.dailyRiddle;
  const quoteStats = results?.quoteOfDay;
  const topQuote = quoteStats?.quotes.reduce(
    (best, row) => (row.count > (best?.count ?? -1) ? row : best),
    quoteStats.quotes[0],
  );

  return (
    <section id="daily-engagement" className="px-5 pt-20 sm:pt-24">
      <div className="mx-auto max-w-[1240px]">
        <Overline>{t("Daily engagement")}</Overline>

        <EngagementInstructions variant="home" className="mt-6" />

        <p className="label mt-8 text-ivory/50">{t("Preview on the home page — play in Fun Lab")}</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {payload.riddle ? (
            <article className="paper gold-frame flex flex-col gap-4 px-5 py-6" style={{ borderRadius: 2 }}>
              <p className="label text-[#B08F4C]">{t("Riddle of the day")}</p>
              <p className="text-[0.8rem] text-[#6E6A5E]">{todayLabel}</p>
              <h3 className="text-[1.2rem] leading-snug text-[#173D32]">{t(payload.riddle.questionKey)}</h3>
              {riddleStats && riddleStats.answered > 0 ? (
                <p className="text-[0.85rem] text-[#6E6A5E]">
                  {t("{pct}% correct answers today ({answered} players)", {
                    pct: riddleStats.correctPct,
                    answered: riddleStats.answered,
                  })}
                </p>
              ) : (
                <p className="text-[0.85rem] text-[#6E6A5E]">{t("No answers yet — be the first in Fun Lab!")}</p>
              )}
              <Link href="/fun-lab#daily-riddle" className="btn btn-dark mt-auto self-start">
                {t("Answer in Fun Lab")}
              </Link>
            </article>
          ) : null}

          {payload.quotes ? (
            <article className="paper gold-frame flex flex-col gap-4 px-5 py-6" style={{ borderRadius: 2 }}>
              <p className="label text-[#B08F4C]">{t("Quote of the day")}</p>
              <p className="text-[0.8rem] text-[#6E6A5E]">{todayLabel}</p>
              {topQuote && topQuote.count > 0 ? (
                <blockquote className="font-display text-[1.05rem] italic leading-snug text-[#173D32]">
                  “{t(topQuote.quoteKey)}”
                  <footer className="mt-2 text-[0.8rem] not-italic text-[#6E6A5E]">
                    — {t(topQuote.authorKey)} · {topQuote.pct}%
                  </footer>
                </blockquote>
              ) : (
                <p className="text-[0.9rem] text-[#6E6A5E]">{t(payload.quotes.introKey)}</p>
              )}
              <Link href="/fun-lab#quote-of-day" className="btn btn-dark mt-auto self-start">
                {t("Vote in Fun Lab")}
              </Link>
            </article>
          ) : null}
        </div>

        <p className="mt-6 text-[0.88rem] text-ivory/70">
          {t("Calendar days hide a small surprise too —")}{" "}
          <Link href="/calendar" className="text-gold underline-offset-2 hover:underline">
            {t("open the advent grid")}
          </Link>
        </p>
      </div>
    </section>
  );
}