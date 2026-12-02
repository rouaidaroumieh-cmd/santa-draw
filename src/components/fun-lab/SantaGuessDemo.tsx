"use client";

import Link from "next/link";
import { useState } from "react";
import { isSantaGuessPageOpen, MAX_SANTA_GUESSES, SANTA_GUESS_PUBLIC_PAGE_OPEN } from "@/lib/santa-guess";
import { formatDateLong } from "@/lib/dates";
import { useLang } from "@/lib/language";
import { useT } from "@/lib/language";
import { FUN_LAB_ROSTER, isFunLabName, type FunLabName } from "@/lib/fun-lab-roster";
import { useFunLab } from "./FunLabContext";

/** Guess Secret Santa pairings; Finish locks your ballot for everyone to read. */
export default function SantaGuessDemo() {
  const t = useT();
  const lang = useLang();
  const { vote, state } = useFunLab();
  const wallOpen = isSantaGuessPageOpen(state.today);
  const ballot = state.mine.santaGuess ?? { guesses: [], finished: false };
  const locked = ballot.finished;
  const [santa, setSanta] = useState<FunLabName | "">("");
  const [recipient, setRecipient] = useState<FunLabName | "">("");
  const [busy, setBusy] = useState(false);

  const addPair = async () => {
    if (locked || busy) return;
    if (!isFunLabName(santa) || !isFunLabName(recipient)) return;
    if (santa === recipient) return;
    if (ballot.guesses.length >= MAX_SANTA_GUESSES) return;
    const key = `${santa}\0${recipient}`;
    if (ballot.guesses.some((g) => `${g.santa}\0${g.recipient}` === key)) return;
    setBusy(true);
    await vote("santa-guess", {
      guesses: [...ballot.guesses, { santa, recipient }],
      finished: false,
    });
    setBusy(false);
    setSanta("");
    setRecipient("");
  };

  const removePair = async (index: number) => {
    if (locked || busy) return;
    const next = ballot.guesses.filter((_, i) => i !== index);
    setBusy(true);
    await vote("santa-guess", { guesses: next, finished: false });
    setBusy(false);
  };

  const finish = async () => {
    if (locked || busy || ballot.guesses.length === 0) return;
    setBusy(true);
    await vote("santa-guess", { guesses: ballot.guesses, finished: true });
    setBusy(false);
  };

  return (
    <div className="paper gold-frame flex flex-col gap-5 px-6 py-7" style={{ borderRadius: 2 }}>
      <div>
        <p className="label text-[#B08F4C]">{t("Guess the Secret Santas")}</p>
        <p className="mt-2 text-[0.9rem] leading-relaxed text-[#4A463C]">
          {t(
            "Add pairings like “X is Secret Santa for Y”. Up to {max} pairs. Tap Finish to lock — then everyone can see your guesses on the results page.",
            { max: MAX_SANTA_GUESSES },
          )}
        </p>
        {wallOpen ? (
          <p className="mt-2 text-[0.85rem] text-[#6E6A5E]">
            <Link href="/fun-lab/santa-guesses" className="text-[#173D32] underline-offset-2 hover:underline">
              {t("View everyone’s guesses")}
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-[0.85rem] text-[#6E6A5E]">
            {t("The public wall opens on {date}.", {
              date: formatDateLong(SANTA_GUESS_PUBLIC_PAGE_OPEN, lang),
            })}
          </p>
        )}
      </div>

      {!locked ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="flex min-w-[140px] flex-1 flex-col gap-1">
            <span className="label text-[#6E6A5E]">{t("Secret Santa (giver)")}</span>
            <select
              value={santa}
              onChange={(e) => setSanta(e.target.value as FunLabName | "")}
              className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
            >
              <option value="">—</option>
              {FUN_LAB_ROSTER.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-[140px] flex-1 flex-col gap-1">
            <span className="label text-[#6E6A5E]">{t("Gifts (receiver)")}</span>
            <select
              value={recipient}
              onChange={(e) => setRecipient(e.target.value as FunLabName | "")}
              className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
            >
              <option value="">—</option>
              {FUN_LAB_ROSTER.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-dark" disabled={busy} onClick={() => void addPair()}>
            {t("Add pairing")}
          </button>
        </div>
      ) : null}

      {ballot.guesses.length === 0 ? (
        <p className="text-[0.88rem] text-[#6E6A5E]">{t("No pairings yet.")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {ballot.guesses.map((g, i) => (
            <li
              key={`${g.santa}-${g.recipient}-${i}`}
              className="flex flex-wrap items-center justify-between gap-2 border border-[rgba(23,61,50,0.2)] px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
            >
              <span className="capitalize">
                <span className="font-medium">{g.santa}</span>
                <span className="text-[#6E6A5E]"> → </span>
                <span className="font-medium">{g.recipient}</span>
              </span>
              {!locked ? (
                <button type="button" className="text-[0.82rem] text-[#6E6A5E] underline" onClick={() => void removePair(i)}>
                  {t("Remove")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {locked ? (
        <p role="status" className="text-[0.9rem] text-[#173D32]">
          {t("Your guesses are locked. See the full wall on the results page.")}
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-gold"
            disabled={busy || ballot.guesses.length === 0}
            onClick={() => void finish()}
          >
            {t("Finish and publish")}
          </button>
        </div>
      )}
    </div>
  );
}