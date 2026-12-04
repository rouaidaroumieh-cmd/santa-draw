"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  isSantaGuessFunLabOpen,
  isSantaGuessPageOpen,
  MAX_SANTA_GUESSES,
  SANTA_GUESS_PUBLIC_PAGE_OPEN,
  SANTA_GUESS_SUBMIT_UNTIL,
  isSantaGuessParticipant,
  usedRecipientNames,
  usedSantaNames,
} from "@/lib/santa-guess";
import { formatDateLong } from "@/lib/dates";
import { useLang, useT } from "@/lib/language";
import { FUN_LAB_ROSTER, isFunLabName, type FunLabName } from "@/lib/fun-lab-roster";
import { useFunLab } from "./FunLabContext";

/** Guess Secret Santa pairings — editable until 19 Dec; public wall from 21 Dec. */
export default function SantaGuessDemo() {
  const t = useT();
  const lang = useLang();
  const { vote, state } = useFunLab();
  const canEdit = isSantaGuessFunLabOpen(state.today);
  const wallOpen = isSantaGuessPageOpen(state.today);
  const ballot = state.mine.santaGuess ?? { guesses: [], finished: false };
  const [santa, setSanta] = useState<FunLabName | "">("");
  const [recipient, setRecipient] = useState<FunLabName | "">("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const atMax = ballot.guesses.length >= MAX_SANTA_GUESSES;

  const takenSanta = useMemo(() => usedSantaNames(ballot.guesses), [ballot.guesses]);
  const takenRecipient = useMemo(() => usedRecipientNames(ballot.guesses), [ballot.guesses]);

  const santaChoices = useMemo(
    () =>
      FUN_LAB_ROSTER.filter(
        (p) => isSantaGuessParticipant(p.name) && !takenSanta.has(p.name) && p.name !== recipient,
      ),
    [takenSanta, recipient],
  );
  const recipientChoices = useMemo(
    () =>
      FUN_LAB_ROSTER.filter(
        (p) => isSantaGuessParticipant(p.name) && !takenRecipient.has(p.name) && p.name !== santa,
      ),
    [takenRecipient, santa],
  );

  useEffect(() => {
    if (santa && (takenSanta.has(santa) || santa === recipient)) setSanta("");
    if (recipient && (takenRecipient.has(recipient) || recipient === santa)) setRecipient("");
  }, [takenSanta, takenRecipient, santa, recipient]);

  const addPair = async () => {
    if (!canEdit || busy) return;
    if (!isFunLabName(santa) || !isFunLabName(recipient)) {
      setNotice(t("Choose a giver and a receiver first."));
      return;
    }
    if (santa === recipient) {
      setNotice(t("Giver and receiver must be different people."));
      return;
    }
    if (!isSantaGuessParticipant(santa) || !isSantaGuessParticipant(recipient)) return;
    if (takenSanta.has(santa)) {
      setNotice(t("{name} is already used as a giver in your list.", { name: santa }));
      return;
    }
    if (takenRecipient.has(recipient)) {
      setNotice(t("{name} is already used as a receiver in your list.", { name: recipient }));
      return;
    }
    if (atMax) {
      setNotice(t("You already have {max} pairings — remove one to add another.", { max: MAX_SANTA_GUESSES }));
      return;
    }
    const key = `${santa}\0${recipient}`;
    if (ballot.guesses.some((g) => `${g.santa}\0${g.recipient}` === key)) {
      setNotice(t("That pairing is already in your list."));
      return;
    }
    setNotice(null);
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
    if (!canEdit || busy) return;
    const next = ballot.guesses.filter((_, i) => i !== index);
    setBusy(true);
    await vote("santa-guess", { guesses: next, finished: false });
    setBusy(false);
  };

  return (
    <div className="paper gold-frame flex flex-col gap-5 px-6 py-7" style={{ borderRadius: 2 }}>
      <div>
        <p className="label text-[#B08F4C]">{t("Guess the Secret Santas")}</p>
        <p className="mt-2 text-[0.9rem] leading-relaxed text-[#4A463C]">
          {t(
            "Add pairings like “X is Secret Santa for Y” (up to {max}). You can change your list until {submitDate}. Nobody else sees it before {wallDate}.",
            {
              max: MAX_SANTA_GUESSES,
              submitDate: formatDateLong(SANTA_GUESS_SUBMIT_UNTIL, lang),
              wallDate: formatDateLong(SANTA_GUESS_PUBLIC_PAGE_OPEN, lang),
            },
          )}
        </p>
        <p className="mt-2 text-[0.85rem] text-[#6E6A5E]">
          {t("Each person can only appear once as giver and once as receiver in your list.")}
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

      {canEdit ? (
        <div className="flex flex-col gap-3">
          <p className="text-[0.85rem] text-[#4A463C]">
            {t("{count} of {max} pairings", { count: ballot.guesses.length, max: MAX_SANTA_GUESSES })}
          </p>
          {atMax ? (
            <p role="status" className="border-l-2 border-[#A33444] bg-[rgba(163,52,68,0.08)] px-4 py-3 text-[0.88rem] text-[#7A1F2B]">
              {t("You already have {max} pairings — remove one to add another.", { max: MAX_SANTA_GUESSES })}
            </p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="flex min-w-[140px] flex-1 flex-col gap-1">
              <span className="label text-[#6E6A5E]">{t("Secret Santa (giver)")}</span>
              <select
                value={santa}
                onChange={(e) => {
                  setNotice(null);
                  setSanta(e.target.value as FunLabName | "");
                }}
                disabled={atMax}
                className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32] disabled:opacity-55"
                style={{ borderRadius: 2 }}
              >
                <option value="">—</option>
                {santaChoices.map((p) => (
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
                onChange={(e) => {
                  setNotice(null);
                  setRecipient(e.target.value as FunLabName | "");
                }}
                disabled={atMax}
                className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32] disabled:opacity-55"
                style={{ borderRadius: 2 }}
              >
                <option value="">—</option>
                {recipientChoices.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-dark"
              disabled={busy || atMax || !santa || !recipient}
              onClick={() => void addPair()}
            >
              {t("Add pairing")}
            </button>
          </div>
          {notice ? (
            <p role="status" className="text-[0.88rem] text-[#7A1F2B]">
              {notice}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-[0.88rem] text-[#6E6A5E]">
          {t("Submissions closed on {date}.", {
            date: formatDateLong(SANTA_GUESS_SUBMIT_UNTIL, lang),
          })}
        </p>
      )}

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
              {canEdit ? (
                <button type="button" className="text-[0.82rem] text-[#6E6A5E] underline" onClick={() => void removePair(i)}>
                  {t("Remove")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {canEdit && ballot.guesses.length > 0 ? (
        <p role="status" className="text-[0.85rem] text-[#6E6A5E]">
          {t("Saved automatically — you can still edit until {date}.", {
            date: formatDateLong(SANTA_GUESS_SUBMIT_UNTIL, lang),
          })}
        </p>
      ) : null}
    </div>
  );
}