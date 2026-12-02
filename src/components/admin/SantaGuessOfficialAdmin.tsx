"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Overline } from "@/components/Chrome";
import {
  isSantaGuessParticipant,
  usedRecipientNames,
  usedSantaNames,
  type SantaGuessLeaderboardRow,
  type SantaGuessPair,
} from "@/lib/santa-guess";
import type { SantaGuessOfficial } from "@/lib/types";
import { useT } from "@/lib/language";
import { FUN_LAB_ROSTER, isFunLabName, type FunLabName } from "@/lib/fun-lab-roster";
import {
  fetchSantaGuessOfficialAdmin,
  lockSantaGuessOfficial,
  saveSantaGuessOfficial,
  unlockSantaGuessOfficial,
} from "@/lib/store";

/** Organiser: enter true Secret Santa pairings, lock, then score everyone’s guesses. */
export default function SantaGuessOfficialAdmin() {
  const t = useT();
  const [official, setOfficial] = useState<SantaGuessOfficial | null>(null);
  const [leaderboard, setLeaderboard] = useState<SantaGuessLeaderboardRow[]>([]);
  const [pairs, setPairs] = useState<SantaGuessPair[]>([]);
  const [santa, setSanta] = useState<FunLabName | "">("");
  const [recipient, setRecipient] = useState<FunLabName | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locked = Boolean(official?.locked);

  const refresh = useCallback(async () => {
    const res = await fetchSantaGuessOfficialAdmin();
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOfficial(res.official);
    setPairs((res.official?.pairs ?? []) as SantaGuessPair[]);
    setLeaderboard(res.leaderboard);
    setError(null);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const takenSanta = useMemo(() => usedSantaNames(pairs), [pairs]);
  const takenRecipient = useMemo(() => usedRecipientNames(pairs), [pairs]);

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

  const persist = async (next: SantaGuessPair[]) => {
    setBusy(true);
    setError(null);
    const res = await saveSantaGuessOfficial(next);
    if (!res.ok) setError(res.error ?? t("Could not save."));
    else await refresh();
    setBusy(false);
  };

  const addPair = async () => {
    if (locked || busy) return;
    if (!isFunLabName(santa) || !isFunLabName(recipient)) return;
    if (santa === recipient || !isSantaGuessParticipant(santa) || !isSantaGuessParticipant(recipient)) return;
    if (takenSanta.has(santa) || takenRecipient.has(recipient)) return;
    const next = [...pairs, { santa, recipient }];
    setSanta("");
    setRecipient("");
    await persist(next);
  };

  const removePair = async (index: number) => {
    if (locked || busy) return;
    await persist(pairs.filter((_, i) => i !== index));
  };

  const lock = async () => {
    if (!window.confirm(t("Lock the official Secret Santa list? Scores will be published on the public page."))) return;
    setBusy(true);
    const res = await lockSantaGuessOfficial();
    if (!res.ok) setError(res.error ?? t("Could not save."));
    else await refresh();
    setBusy(false);
  };

  const unlock = async () => {
    if (!window.confirm(t("Unlock official answers? Colleagues will no longer see the scoreboard."))) return;
    setBusy(true);
    const res = await unlockSantaGuessOfficial();
    if (!res.ok) setError(res.error ?? t("Could not save."));
    else await refresh();
    setBusy(false);
  };

  return (
    <div>
      <Overline>{t("Secret Santa — official answers")}</Overline>
      <div className="paper gold-frame mt-6 px-6 py-7 sm:px-8" style={{ borderRadius: 2 }}>
        <p className="text-[0.92rem] leading-relaxed text-[#4A463C]">
          {t(
            "Enter the real giver → receiver pairings. When you lock, the Fun Lab page ranks colleagues by how many correct guesses they made.",
          )}
        </p>
        {locked ? (
          <p className="label mt-3 text-[#245C46]">
            {t("Locked — {count} official pairings", { count: pairs.length })}
          </p>
        ) : (
          <p className="label mt-3 text-[#6E6A5E]">{t("Draft — not visible on the public scoreboard yet.")}</p>
        )}

        {!locked ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="flex min-w-[140px] flex-1 flex-col gap-1">
              <span className="label text-[#6E6A5E]">{t("Secret Santa (giver)")}</span>
              <select
                value={santa}
                onChange={(e) => setSanta(e.target.value as FunLabName | "")}
                className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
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
                onChange={(e) => setRecipient(e.target.value as FunLabName | "")}
                className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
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
            <button type="button" className="btn btn-dark" disabled={busy} onClick={() => void addPair()}>
              {t("Add pairing")}
            </button>
          </div>
        ) : null}

        {pairs.length === 0 ? (
          <p className="mt-5 text-[0.9rem] text-[#6E6A5E]">{t("No official pairings yet.")}</p>
        ) : (
          <ul className="mt-5 flex flex-col gap-2">
            {pairs.map((g, i) => (
              <li
                key={`${g.santa}-${g.recipient}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 border border-[rgba(23,61,50,0.2)] px-3 py-2 capitalize text-[#173D32]"
                style={{ borderRadius: 2 }}
              >
                <span>
                  <span className="font-medium">{g.santa}</span>
                  <span className="text-[#6E6A5E]"> → </span>
                  <span className="font-medium">{g.recipient}</span>
                </span>
                {!locked ? (
                  <button
                    type="button"
                    className="text-[0.82rem] text-[#6E6A5E] underline"
                    disabled={busy}
                    onClick={() => void removePair(i)}
                  >
                    {t("Remove")}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {locked ? (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void unlock()}>
              {t("Unlock to edit")}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-gold"
              disabled={busy || pairs.length === 0}
              onClick={() => void lock()}
            >
              {t("Lock official answers")}
            </button>
          )}
        </div>

        {leaderboard.length > 0 ? (
          <div className="rule-solid mt-8 pt-6">
            <p className="label text-[#5C4A1F]">
              {locked ? t("Scoreboard (published when wall is open)") : t("Scoreboard preview")}
            </p>
            <ol className="mt-4 flex flex-col gap-2">
              {leaderboard.map((row) => (
                <li
                  key={row.name}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[rgba(23,61,50,0.15)] px-3 py-2"
                  style={{ borderRadius: 2 }}
                >
                  <span className="capitalize text-[#173D32]">
                    <span className="tabular font-medium text-[#B08F4C]">#{row.rank}</span> {row.name}
                  </span>
                  <span className="text-[0.88rem] text-[#4A463C]">
                    {t("{correct} correct of {attempted}", { correct: row.correct, attempted: row.attempted })}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-5 text-[0.9rem] text-[#7A1F2B]">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}