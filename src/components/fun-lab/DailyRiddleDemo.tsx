"use client";

import { useEffect, useState } from "react";
import type { DailyRiddle } from "@/lib/daily-engagement-content";
import { formatDateLong } from "@/lib/dates";
import { useLang, useT } from "@/lib/language";
import { useFunLab } from "./FunLabContext";

/** Daily riddle — one locked answer per person per working day (PIN session). */
export default function DailyRiddleDemo() {
  const t = useT();
  const lang = useLang();
  const { state, vote } = useFunLab();
  const [riddle, setRiddle] = useState<DailyRiddle | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/daily-engagement", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { riddle?: DailyRiddle | null } | null) => {
        if (!cancelled) setRiddle(data?.riddle ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [state.today]);

  const mine = state.mine.dailyRiddle;
  const locked = Boolean(mine && mine.date === state.today);
  const todayLabel = state.today ? formatDateLong(state.today, lang) : "";

  if (!riddle) {
    return (
      <p className="text-[0.9rem] text-[#6E6A5E]">
        {t("No riddle is scheduled for today — check back on the next working day.")}
      </p>
    );
  }

  const answered = Object.values(state.dailyRiddle).filter((b) => b.date === state.today).length;
  const correct = Object.values(state.dailyRiddle).filter((b) => b.date === state.today && b.correct).length;
  const pct = answered === 0 ? 0 : Math.round((correct / answered) * 100);

  return (
    <div className="paper gold-frame flex flex-col gap-5 px-6 py-7" style={{ borderRadius: 2 }}>
      <div>
        <p className="label text-[#B08F4C]">{t("Riddle of the day")}</p>
        <p className="mt-1 text-[0.8rem] text-[#6E6A5E]">{todayLabel}</p>
        <h3 className="mt-3 text-[1.25rem] leading-snug text-[#173D32]">{t(riddle.questionKey)}</h3>
        <p className="mt-2 text-[0.85rem] italic text-[#6E6A5E]">{t(riddle.hintKey)}</p>
        <p className="mt-2 text-[0.85rem] text-[#6E6A5E]">
          {locked
            ? t("Your answer is locked.")
            : t("One answer only — choose, then it locks.")}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {riddle.options.map((opt) => {
          const selected = mine?.choice === opt.id;
          const className = selected
            ? "border border-[#173D32] bg-[rgba(23,61,50,0.12)] px-4 py-3 text-left text-[#173D32]"
            : locked
              ? "border border-[rgba(23,61,50,0.15)] px-4 py-3 text-left opacity-55"
              : "border border-[rgba(23,61,50,0.25)] px-4 py-3 text-left transition-colors hover:border-[#B08F4C]";
          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => void vote("daily-riddle", opt.id)}
              className={className}
              style={{ borderRadius: 2 }}
            >
              {t(opt.labelKey)}
            </button>
          );
        })}
      </div>

      {locked && mine ? (
        <p
          role="status"
          className={`border px-4 py-3 text-[0.9rem] ${
            mine.correct
              ? "border-[rgba(36,92,70,0.35)] bg-[rgba(36,92,70,0.12)] text-[#173D32]"
              : "border-[rgba(176,80,80,0.35)] bg-[rgba(176,80,80,0.08)] text-[#173D32]"
          }`}
          style={{ borderRadius: 2 }}
        >
          {mine.correct ? t("Well done — that’s the right answer!") : t("Not quite — the team still had fun trying.")}
        </p>
      ) : null}

      <p className="text-[0.82rem] text-[#6E6A5E]">
        {t("{answered} answers today · {pct}% correct (no names shown)", {
          answered,
          pct,
        })}
      </p>
    </div>
  );
}