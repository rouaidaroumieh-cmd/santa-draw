"use client";

import Link from "next/link";
import { useT } from "@/lib/language";

export type EngagementInstructionsVariant = "home" | "fun-lab-guest" | "fun-lab-signed-in" | "calendar";

type Props = {
  variant: EngagementInstructionsVariant;
  className?: string;
};

/** Shared “what to do” steps for daily engagement — home, Fun Lab, calendar. */
export default function EngagementInstructions({ variant, className = "" }: Props) {
  const t = useT();
  const dark = variant === "home" || variant === "calendar" || variant === "fun-lab-signed-in";
  const boxClass = dark
    ? "border border-[rgba(214,181,109,0.45)] bg-[rgba(9,30,24,0.55)] text-ivory/85"
    : "paper gold-frame text-[#4A463C]";

  const titleClass = dark ? "label text-gold" : "label text-[#B08F4C]";
  const mutedClass = dark ? "text-ivory/55" : "text-[#6E6A5E]";
  const stepClass = dark ? "text-ivory/80" : "text-[#4A463C]";
  const linkClass = dark ? "text-gold underline-offset-2 hover:underline" : "text-[#173D32] underline-offset-2 hover:underline";

  const intro =
    variant === "home"
      ? t(
          "This is just for fun — you do not need it for the Christmas draw. On this home page you read the riddle and a random festive quote. To play and vote, use Fun Lab with your name and PIN.",
        )
      : variant === "calendar"
        ? t(
            "This calendar shows the draw (locked names on working days) and a small surprise on every date. Surprises are free to open — no PIN. The riddle and quote require Fun Lab.",
          )
        : variant === "fun-lab-guest"
          ? t(
              "You are on Fun Lab — this is where you play. Sign in below with your roster name and PIN, then start with the daily riddle and quote at the top of the page.",
            )
          : t(
              "You are signed in. Do these two quick actions first (they reset each working day), then scroll for polls and games.",
            );

  return (
    <div className={`px-5 py-6 sm:px-7 ${boxClass} ${className}`} style={{ borderRadius: 2 }}>
      <p className={titleClass}>{t("What to do today")}</p>
      <p className={`mt-3 max-w-[720px] text-[0.95rem] leading-relaxed ${stepClass}`}>{intro}</p>

      {variant === "calendar" ? (
        <ol className={`mt-4 flex max-w-[720px] list-decimal flex-col gap-2 pl-5 text-[0.92rem] leading-relaxed ${stepClass}`}>
          <li>{t("Tap a grey “Upcoming” day or a weekend day to read that day’s mini surprise.")}</li>
          <li>
            {t("Tap a golden “Completed” day to see who was drawn — the surprise is at the bottom of the same window.")}
          </li>
          <li>
            {t("For the daily riddle and quote, open")}{" "}
            <Link href="/fun-lab#daily-riddle" className={linkClass}>
              {t("Fun Lab")}
            </Link>{" "}
            {t("with your PIN — sections “Riddle of the day” and “Quote of the day”.")}
          </li>
        </ol>
      ) : variant === "fun-lab-guest" ? (
        <ol className={`mt-4 flex max-w-[720px] list-decimal flex-col gap-2 pl-5 text-[0.92rem] leading-relaxed ${stepClass}`}>
          <li>{t("Below: choose your name on the roster and enter your 4-digit PIN.")}</li>
          <li>{t("After login, at the top: one tap on the riddle answer, then one quote vote.")}</li>
          <li>
            {t("Optional: guess Secret Santa pairings, then read")}{" "}
            <Link href="/fun-lab/santa-guesses" className={linkClass}>
              {t("everyone’s guesses")}
            </Link>
            .
          </li>
          <li>
            {t("Calendar surprises (no PIN):")}{" "}
            <Link href="/calendar" className={linkClass}>
              {t("Calendar")}
            </Link>
            .
          </li>
        </ol>
      ) : variant === "fun-lab-signed-in" ? (
        <ol className={`mt-4 flex max-w-[720px] list-decimal flex-col gap-2 pl-5 text-[0.92rem] leading-relaxed ${stepClass}`}>
          <li>
            <a href="#daily-riddle" className={linkClass}>
              {t("Riddle of the day")}
            </a>
            {t(" — pick one of four answers (locks after one try).")}
          </li>
          <li>
            <a href="#quote-of-day" className={linkClass}>
              {t("Quote of the day")}
            </a>
            {t(" — vote for one of three lines (locks after one vote).")}
          </li>
          <li>
            <a href="#santa-guess" className={linkClass}>
              {t("Guess the Secret Santas")}
            </a>
            {t(" — add pairings, Finish, then see")}{" "}
            <Link href="/fun-lab/santa-guesses" className={linkClass}>
              {t("the public wall")}
            </Link>
            .
          </li>
        </ol>
      ) : (
        <ol className={`mt-4 flex max-w-[720px] list-decimal flex-col gap-2 pl-5 text-[0.92rem] leading-relaxed ${stepClass}`}>
          <li>
            {t("Open")}{" "}
            <Link href="/fun-lab" className={linkClass}>
              {t("Fun Lab")}
            </Link>{" "}
            {t("in the menu.")}
          </li>
          <li>{t("Sign in with your first name (as on the roster) and your 4-digit PIN.")}</li>
          <li>{t("At the top: tap one answer for the riddle, then vote for one quote.")}</li>
          <li>
            {t("Optional: Secret Santa guesses in Fun Lab, or a calendar surprise in")}{" "}
            <Link href="/calendar" className={linkClass}>
              {t("Calendar")}
            </Link>
            .
          </li>
        </ol>
      )}

      <p className={`mt-4 text-[0.85rem] ${mutedClass}`}>
        {t("Each working day: one riddle answer and one quote vote — then they lock.")}
      </p>

      {variant === "home" ? (
        <Link href="/fun-lab#daily-riddle" className="btn btn-gold mt-5 inline-flex">
          {t("Go to Fun Lab — answer today")}
        </Link>
      ) : variant === "calendar" ? (
        <Link href="/fun-lab#daily-riddle" className="btn btn-gold mt-5 inline-flex">
          {t("Go to Fun Lab — riddle and quote")}
        </Link>
      ) : null}
    </div>
  );
}