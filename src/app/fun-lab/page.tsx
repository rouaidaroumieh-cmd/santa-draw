"use client";

import { Overline, PageShell } from "@/components/Chrome";
import EngagementInstructions from "@/components/EngagementInstructions";
import ChristmasFactsDemo from "@/components/fun-lab/ChristmasFactsDemo";
import DailyRiddleDemo from "@/components/fun-lab/DailyRiddleDemo";
import ElfVoteDemo from "@/components/fun-lab/ElfVoteDemo";
import QuoteOfDayDemo from "@/components/fun-lab/QuoteOfDayDemo";
import SantaGuessDemo from "@/components/fun-lab/SantaGuessDemo";
import { FunLabProvider, useFunLab } from "@/components/fun-lab/FunLabContext";
import FunLabLogin from "@/components/fun-lab/FunLabLogin";
import GuessElfDemo from "@/components/fun-lab/GuessElfDemo";
import MemoryMatchDemo from "@/components/fun-lab/MemoryMatchDemo";
import MostLikelyDemo from "@/components/fun-lab/MostLikelyDemo";
import PollDemo from "@/components/fun-lab/PollDemo";
import { useScrollToHashWhen } from "@/hooks/useScrollToHashWhen";
import { formatDateLong } from "@/lib/dates";
import { isSantaGuessFunLabOpen, SANTA_GUESS_SUBMIT_UNTIL } from "@/lib/santa-guess";
import { useT, useLang } from "@/lib/language";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const FUN_LAB_HASH_TARGETS: Record<string, string> = {
  "daily-riddle": "Daily · Riddle of the day",
  "quote-of-day": "Daily · Quote of the day",
  "santa-guess": "Guess the Secret Santas",
};

function funLabHashSectionLabel(hash: string, t: (key: string) => string): string | null {
  const id = hash.replace(/^#/, "").trim();
  if (!id) return null;
  const key = FUN_LAB_HASH_TARGETS[id];
  return key ? t(key) : null;
}

function LabSection({
  title,
  how,
  children,
}: {
  title: string;
  how: string;
  children: ReactNode;
}) {
  return (
    <section>
      <Overline>{title}</Overline>
      <p className="mt-3 max-w-[720px] text-[0.95rem] leading-relaxed text-ivory/70">{how}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function FunLabBody() {
  const t = useT();
  const lang = useLang();
  const { ready, name, logout, error, state } = useFunLab();
  const santaGuessOpen = isSantaGuessFunLabOpen(state.today);
  const [locationHash, setLocationHash] = useState("");
  const [pendingHashLabel, setPendingHashLabel] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setLocationHash(window.location.hash);
      setPendingHashLabel(funLabHashSectionLabel(window.location.hash, t));
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [t]);

  useScrollToHashWhen(ready && Boolean(name), locationHash);

  if (!ready) {
    return (
      <p className="px-5 py-16 text-center font-display text-[1.2rem] italic text-ivory/70">
        {t("Loading…")}
      </p>
    );
  }

  if (!name) {
    return (
      <div className="mx-auto max-w-[860px] px-5 py-14 sm:py-16">
        {pendingHashLabel ? (
          <p
            role="status"
            className="mb-6 border border-[rgba(214,181,109,0.4)] bg-[rgba(9,30,24,0.45)] px-4 py-3 text-[0.92rem] leading-relaxed text-ivory/85"
            style={{ borderRadius: 2 }}
          >
            {t("Sign in below — we will scroll to “{section}” as soon as you are connected.", {
              section: pendingHashLabel,
            })}
          </p>
        ) : null}
        <EngagementInstructions variant="fun-lab-guest" className="mb-8" />
        <FunLabLogin />
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-[rgba(214,181,109,0.22)] bg-[rgba(9,30,24,0.55)] px-5 py-3">
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-3">
          <p className="text-[0.9rem] text-ivory/85">
            {t("Signed in as")}{" "}
            <span className="capitalize text-gold">{name}</span>
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            {t("Sign out")}
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="px-5 py-3 text-center text-[0.9rem] text-[#ffb4bc]">
          {t(error)}
        </p>
      ) : null}

      <div className="mx-auto max-w-[860px] px-5 pt-8">
        <EngagementInstructions variant="fun-lab-signed-in" />
      </div>

      <div className="mx-auto flex max-w-[860px] flex-col gap-14 px-5 py-10 sm:py-14">
        <div id="daily-riddle" className="scroll-mt-28">
          <LabSection
            title={t("Daily · Riddle of the day")}
            how={t(
              "One festive brain-teaser per working day. Answer once — we show team stats without names on the home page.",
            )}
          >
            <DailyRiddleDemo />
          </LabSection>
        </div>

        <div id="quote-of-day" className="scroll-mt-28">
          <LabSection
            title={t("Daily · Quote of the day")}
            how={t("Three lines to vote from. Pick the mood of the team — one vote per day.")}
          >
            <QuoteOfDayDemo />
          </LabSection>
        </div>

        <div id="santa-guess" className="scroll-mt-28">
          {santaGuessOpen ? (
            <LabSection
              title={t("Guess the Secret Santas")}
              how={t(
                "Not a daily game — edit your list until 19 December. Others only see the wall from 21 December.",
              )}
            >
              <SantaGuessDemo />
            </LabSection>
          ) : (
            <section>
              <Overline>{t("Guess the Secret Santas")}</Overline>
              <p className="mt-3 max-w-[720px] text-[0.95rem] leading-relaxed text-ivory/70">
                {t("Submissions closed on {date}. Published guesses appear on the wall from 21 December.", {
                  date: formatDateLong(SANTA_GUESS_SUBMIT_UNTIL, lang),
                })}
              </p>
              <Link href="/fun-lab/santa-guesses" className="btn btn-ghost mt-4 inline-flex">
                {t("Santa guesses")}
              </Link>
            </section>
          )}
        </div>

        <LabSection
          title={t("1 · Poll of the day")}
          how={t(
            "One office question. Each person votes once. After voting, the bars update live — your choice is locked.",
          )}
        >
          <PollDemo />
        </LabSection>

        <LabSection
          title={t("2 · Elf costume vote")}
          how={t(
            "Vote for your favourite elf look among the 20 colleagues. One vote only — once cast, it is locked. The podium (top 3) updates live below.",
          )}
        >
          <ElfVoteDemo />
        </LabSection>

        <LabSection
          title={t("3 · Memory match")}
          how={t(
            "Find matching elf photo pairs. Fewer moves is better — your personal best is saved on the shared leaderboard.",
          )}
        >
          <MemoryMatchDemo />
        </LabSection>

        <LabSection
          title={t("4 · Who is this elf?")}
          how={t(
            "Ten blurred elves. Guess each colleague among 4 names. Your best score is saved on the shared leaderboard — a perfect 10/10 gets a tada celebration.",
          )}
        >
          <GuessElfDemo />
        </LabSection>

        <LabSection
          title={t("5 · Most likely to…")}
          how={t(
            "Ten fun questions. Vote for the colleague who fits best on each one. On the last question, tap Finish to lock your answers — leaders appear on the home page.",
          )}
        >
          <MostLikelyDemo />
        </LabSection>

        <LabSection
          title={t("6 · Who’s behind the Christmas fact?")}
          how={t(
            "Anonymous festive facts. Vote who you think each one belongs to. Finish locks your ballot — tallies appear on the home page.",
          )}
        >
          <ChristmasFactsDemo />
        </LabSection>
      </div>
    </>
  );
}

/** Fun Lab — PIN-gated polls, votes and mini-games. Shared results on home. */
export default function FunLabPage() {
  const t = useT();

  return (
    <PageShell current="fun">
      <section className="relative isolate overflow-hidden border-b border-[rgba(214,181,109,0.22)]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(90% 120% at 12% 0%, rgba(36,92,70,0.85) 0%, rgba(15,43,35,0.9) 55%, #0d2620 100%)",
          }}
        />
        <div className="relative mx-auto max-w-[1240px] px-5 py-14 sm:py-16">
          <p className="label label-gold">{t("Fun Lab")}</p>
          <h1 className="mt-4 text-[clamp(2.2rem,6.5vw,4.4rem)] leading-[0.95] text-ivory">
            {t("Try the ideas")}
            <span className="block text-gold">{t("Pick what we keep")}</span>
          </h1>
          <p className="mt-5 max-w-[640px] font-display text-[1.1rem] italic leading-relaxed text-ivory/80">
            {t(
              "Playable prototypes: polls, elf votes, memory match, guess-who, “most likely to…” and Christmas facts. Scores and votes are shared — unlock with your personal PIN.",
            )}
          </p>
          <p className="mt-4 max-w-[640px] text-[0.9rem] leading-relaxed text-ivory/55">
            {t(
              "Start with the daily riddle and quote after you sign in — scroll down for polls, votes and games.",
            )}
          </p>
          <p className="mt-5">
            <Link href="/games" className="btn btn-gold">
              {t("Christmas Office Games")}
            </Link>
          </p>
        </div>
      </section>

      <FunLabProvider>
        <FunLabBody />
      </FunLabProvider>
    </PageShell>
  );
}
