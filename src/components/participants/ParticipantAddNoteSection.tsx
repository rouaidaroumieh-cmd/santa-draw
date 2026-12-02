"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Overline } from "@/components/Chrome";
import FunLabLogin from "@/components/fun-lab/FunLabLogin";
import { FunLabProvider, useFunLab } from "@/components/fun-lab/FunLabContext";
import type { ParticipantStat } from "@/lib/draw-engine";
import { useT } from "@/lib/language";
import type { CampaignState } from "@/lib/types";

function participantIdForFunLabName(state: CampaignState, funLabName: string): string | null {
  const needle = funLabName.trim().toLowerCase();
  const hit = state.participants.find((p) => p.name.trim().toLowerCase() === needle);
  return hit?.id ?? null;
}

function AddNoteForm({
  state,
  stats,
  onSaved,
}: {
  state: CampaignState;
  stats: ParticipantStat[];
  onSaved: () => void;
}) {
  const t = useT();
  const { ready, name } = useFunLab();
  const [subjectId, setSubjectId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selfId = name ? participantIdForFunLabName(state, name) : null;

  const choices = useMemo(
    () => stats.filter((p) => p.id !== selfId).sort((a, b) => a.name.localeCompare(b.name)),
    [stats, selfId],
  );

  const loadMine = useCallback(
    async (id: string) => {
      if (!name || !id) {
        setMessage("");
        return;
      }
      const res = await fetch(`/api/participants/notes?subject=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as {
        notes?: { authorName: string; message: string }[];
      } | null;
      const mine = data?.notes?.find((n) => n.authorName === name);
      setMessage(mine?.message ?? "");
    },
    [name],
  );

  useEffect(() => {
    if (!subjectId) {
      setMessage("");
      return;
    }
    void loadMine(subjectId);
  }, [subjectId, loadMine]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name || !subjectId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/participants/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, message }),
      });
      const data = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        const serverErr = data?.error ?? "";
        if (res.status === 503 || serverErr.includes("database up to date")) {
          setError(t("Notes are not available yet — the database needs the latest schema (participant_notes)."));
        } else {
          setError(serverErr || t("Could not save."));
        }
        return;
      }
      onSaved();
      setSubjectId("");
      setMessage("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="paper gold-frame px-6 py-7 bg-no-repeat"
      style={{ borderRadius: 2, backgroundSize: "100% auto" }}
    >
      {!ready ? (
        <p className="text-[0.9rem] text-[#6E6A5E]">{t("Loading…")}</p>
      ) : !name ? (
        <>
          <p className="mb-4 text-[0.9rem] leading-relaxed text-[#4A463C]">
            {t("Sign in with your Fun Lab PIN to share a hint about a colleague.")}
          </p>
          <FunLabLogin />
        </>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="label text-[#6E6A5E]">{t("About which colleague?")}</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
              required
            >
              <option value="">{t("Choose a name")}</option>
              {choices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="label text-[#6E6A5E]">{t("Your hint")}</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              rows={4}
              className="w-full border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
              placeholder={t("Sizes, favourite treats, hobbies, things they’ve mentioned…")}
              required
            />
          </label>

          {error ? (
            <p role="alert" className="text-[0.85rem] text-[#7A1F2B]">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn-gold self-start" disabled={busy || !subjectId}>
            {t("Save note")}
          </button>
          <p className="text-[0.8rem] text-[#6E6A5E]">
            {t("One note per colleague from you — edit here anytime. Signed in as")}{" "}
            <span className="capitalize text-[#173D32]">{name}</span>.
          </p>
        </form>
      )}
    </div>
  );
}

export default function ParticipantAddNoteSection({
  state,
  stats,
  onSaved,
}: {
  state: CampaignState;
  stats: ParticipantStat[];
  onSaved: () => void;
}) {
  const t = useT();
  return (
    <div className="mt-14 border-t border-[rgba(214,181,109,0.22)] pt-14">
      <Overline>{t("Help their Secret Santa")}</Overline>
      <p className="mt-3 text-[0.92rem] leading-relaxed text-ivory/70">
        {t(
          "Pick a colleague and share something you know about them — tastes, hobbies, little details — so their Secret Santa can choose a better gift. Everyone can read it when they open that person’s card.",
        )}
      </p>
      <div className="mt-6 w-full">
        <FunLabProvider>
          <AddNoteForm state={state} stats={stats} onSaved={onSaved} />
        </FunLabProvider>
      </div>
    </div>
  );
}