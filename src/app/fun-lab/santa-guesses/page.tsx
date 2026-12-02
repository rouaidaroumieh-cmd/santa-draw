"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Overline, PageShell } from "@/components/Chrome";
import { formatDateLong } from "@/lib/dates";
import type { SantaGuessPublicResults } from "@/lib/santa-guess";
import { useLang, useT } from "@/lib/language";

/** Public wall: who guessed which Secret Santa pairings (after Finish). */
export default function SantaGuessesPage() {
  const t = useT();
  const lang = useLang();
  const [results, setResults] = useState<SantaGuessPublicResults | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(`/api/fun-lab/santa-guesses?t=${Date.now()}`, { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<{ results: SantaGuessPublicResults }>) : null))
        .then((data) => {
          if (!cancelled && data?.results) setResults(data.results);
        })
        .catch(() => undefined);
    void load();
    const timer = setInterval(() => void load(), 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <PageShell current="santa-guesses">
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
          <h1 className="mt-4 text-[clamp(2rem,5.5vw,3.6rem)] leading-[0.95] text-ivory">
            {t("Secret Santa guesses")}
          </h1>
          <p className="mt-4 max-w-[640px] text-[0.95rem] leading-relaxed text-ivory/75">
            {t(
              "Each colleague adds pairings in Fun Lab (with PIN), then taps Finish. This page lists everyone’s published guesses — who thinks X is Santa for Y.",
            )}
          </p>
          <p className="mt-5">
            <Link href="/fun-lab#santa-guess" className="btn btn-gold">
              {t("Add your guesses in Fun Lab")}
            </Link>
          </p>
        </div>
      </section>

      <section className="px-5 py-14 sm:py-18">
        <div className="mx-auto max-w-[960px]">
          {!results ? (
            <p className="text-ivory/60">{t("Loading…")}</p>
          ) : results.locked && results.opensOn ? (
            <div
              className="border border-[rgba(214,181,109,0.45)] bg-[rgba(9,30,24,0.55)] px-6 py-8 text-ivory/85"
              style={{ borderRadius: 2 }}
            >
              <p className="label text-gold">{t("Not open yet")}</p>
              <p className="mt-3 max-w-[560px] text-[0.95rem] leading-relaxed">
                {t("The public wall opens on {date}. You can still add your guesses in Fun Lab from 19 December.", {
                  date: formatDateLong(results.opensOn, lang),
                })}
              </p>
              <Link href="/fun-lab#santa-guess" className="btn btn-gold mt-6 inline-flex">
                {t("Fun Lab")}
              </Link>
            </div>
          ) : (
            <>
              <p className="label text-gold">
                {t("{count} of 20 published ballots", { count: results.finishedCount })}
              </p>

              {results.pairTally.length > 0 ? (
                <div className="mt-10">
                  <Overline>{t("Most popular pairings")}</Overline>
                  <ul className="mt-4 flex flex-col gap-2">
                    {results.pairTally.slice(0, 12).map((row) => (
                      <li
                        key={`${row.santa}-${row.recipient}`}
                        className="paper gold-frame px-4 py-3 capitalize text-[#173D32]"
                        style={{ borderRadius: 2 }}
                      >
                        <span className="font-medium">{row.santa}</span>
                        <span className="text-[#6E6A5E]"> → </span>
                        <span className="font-medium">{row.recipient}</span>
                        <span className="ml-2 text-[0.85rem] text-[#6E6A5E]">
                          · {t("{count} guesses", { count: row.count })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-12">
                <Overline>{t("By colleague")}</Overline>
                {results.guessers.length === 0 ? (
                  <p className="mt-5 text-[0.95rem] text-ivory/60">{t("No published guesses yet.")}</p>
                ) : (
                  <div className="mt-6 flex flex-col gap-5">
                    {results.guessers.map((row) => (
                      <article
                        key={row.name}
                        className="paper gold-frame px-5 py-5"
                        style={{ borderRadius: 2 }}
                      >
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={row.photo} alt="" className="h-12 w-12 rounded-full object-cover" />
                          <h2 className="capitalize text-[1.25rem] text-[#173D32]" style={{ fontWeight: 600 }}>
                            {row.name}
                          </h2>
                        </div>
                        <ul className="mt-4 flex flex-col gap-2">
                          {row.guesses.map((g, i) => (
                            <li key={`${g.santa}-${g.recipient}-${i}`} className="text-[0.95rem] capitalize text-[#4A463C]">
                              <span className="font-medium text-[#173D32]">{g.santa}</span>
                              <span className="text-[#6E6A5E]"> → </span>
                              <span className="font-medium text-[#173D32]">{g.recipient}</span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link href="/fun-lab" className="btn btn-ghost">
                  {t("Fun Lab")}
                </Link>
                <Link href="/" className="btn btn-dark">
                  {t("Back to home")}
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}