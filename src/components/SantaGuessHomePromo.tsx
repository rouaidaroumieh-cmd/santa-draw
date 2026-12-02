"use client";

import Link from "next/link";
import { Overline } from "@/components/Chrome";
import { CAMPAIGN_END, formatDateLong } from "@/lib/dates";
import {
  isSantaGuessFunLabOpen,
  isSantaGuessPageOpen,
  SANTA_GUESS_PUBLIC_PAGE_OPEN,
  SANTA_GUESS_SUBMIT_UNTIL,
} from "@/lib/santa-guess";
import { useLang, useT } from "@/lib/language";
import { useCampaign } from "@/lib/store";

/** Home spotlight — Secret Santa guessing game (Fun Lab until 19, wall from 21). */
export default function SantaGuessHomePromo() {
  const t = useT();
  const lang = useLang();
  const campaign = useCampaign();
  const today = campaign?.today ?? "";

  if (today && today > CAMPAIGN_END) return null;

  const canEdit = isSantaGuessFunLabOpen(today);
  const wallOpen = isSantaGuessPageOpen(today);

  return (
    <section id="secret-santa-guesses" className="px-5 pt-14 sm:pt-16">
      <div className="mx-auto max-w-[1240px]">
        <div
          className="relative overflow-hidden border border-[rgba(214,181,109,0.55)] bg-[rgba(9,30,24,0.72)] px-6 py-8 sm:px-10 sm:py-10"
          style={{
            borderRadius: 2,
            boxShadow: "0 0 0 1px rgba(214,181,109,0.12) inset, 0 12px 40px rgba(0,0,0,0.25)",
          }}
        >
          <div
            className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full opacity-30"
            style={{ background: "radial-gradient(circle, #D6B56D 0%, transparent 70%)" }}
            aria-hidden
          />
          <Overline>{t("Season highlight")}</Overline>
          <h2 className="mt-4 text-[clamp(1.65rem,4.5vw,2.35rem)] leading-tight text-ivory">
            {t("Guess the Secret Santas")}
          </h2>
          <p className="mt-3 max-w-[640px] text-[0.95rem] leading-relaxed text-ivory/80">
            {canEdit
              ? t(
                  "Who secretly gifts whom? Build your list in Fun Lab — change it until {submitDate}. The team wall opens {wallDate}.",
                  {
                    submitDate: formatDateLong(SANTA_GUESS_SUBMIT_UNTIL, lang),
                    wallDate: formatDateLong(SANTA_GUESS_PUBLIC_PAGE_OPEN, lang),
                  },
                )
              : wallOpen
                ? t("The guess wall is live — see who thinks X is Secret Santa for Y.")
                : t("Submissions are closed. The public wall opens on {date}.", {
                    date: formatDateLong(SANTA_GUESS_PUBLIC_PAGE_OPEN, lang),
                  })}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {canEdit ? (
              <Link href="/fun-lab#santa-guess" className="btn btn-gold">
                {t("Open Secret Santa guesses")}
              </Link>
            ) : null}
            {wallOpen ? (
              <Link href="/fun-lab/santa-guesses" className="btn btn-gold">
                {t("View the guess wall")}
              </Link>
            ) : canEdit ? (
              <Link href="/fun-lab/santa-guesses" className="btn btn-ghost">
                {t("About the wall")}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}