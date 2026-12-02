"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Avatar from "@/components/Avatar";
import { Overline } from "@/components/Chrome";
import FunLabLogin from "@/components/fun-lab/FunLabLogin";
import { FunLabProvider, useFunLab } from "@/components/fun-lab/FunLabContext";
import type { ParticipantStat } from "@/lib/draw-engine";
import { formatDateShort, ordinal } from "@/lib/dates";
import type { Lang } from "@/lib/i18n";
import { useLang, useT } from "@/lib/language";
import type { CampaignState } from "@/lib/types";

type Note = {
  subjectId: string;
  authorName: string;
  message: string;
  updatedAt: string;
};

function participantIdForFunLabName(state: CampaignState, funLabName: string): string | null {
  const needle = funLabName.trim().toLowerCase();
  const hit = state.participants.find((p) => p.name.trim().toLowerCase() === needle);
  return hit?.id ?? null;
}

function PanelBody({
  state,
  selected,
}: {
  state: CampaignState;
  selected: ParticipantStat | null;
}) {
  const t = useT();
  const lang: Lang = useLang();
  const { ready, name } = useFunLab();
  const [notes, setNotes] = useState<Note[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotes = useCallback(async (subjectId: string) => {
    const res = await fetch(`/api/participants/notes?subject=${encodeURIComponent(subjectId)}`, {
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { notes?: Note[] } | null;
    setNotes(data?.notes ?? []);
  }, []);

  useEffect(() => {
    if (!selected) {
      setNotes([]);
      setMessage("");
      return;
    }
    void loadNotes(selected.id);
  }, [selected, loadNotes]);

  useEffect(() => {
    if (!name || !selected) return;
    const mine = notes.find((n) => n.authorName === name);
    if (mine) setMessage(mine.message);
  }, [name, notes, selected]);

  if (!selected) {
    return (
      <div className="paper gold-frame px-6 py-8 text-center" style={{ borderRadius: 2 }}>
        <p className="text-[0.95rem] text-[#6E6A5E]">{t("Tap a colleague above to see stats and fun facts from the team.")}</p>
      </div>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/participants/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: selected.id, message }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; notes: Note[] }
        | { ok: false; error?: string }
        | null;
      if (!res.ok || !data || !("ok" in data) || !data.ok) {
        setError(data && "error" in data ? (data.error ?? t("Could not save.")) : t("Could not save."));
        return;
      }
      setNotes(data.notes);
    } finally {
      setBusy(false);
    }
  };

  const selfId = name ? participantIdForFunLabName(state, name) : null;
  const isSelf = selfId === selected.id;

  return (
    <div className="flex flex-col gap-6">
      <div className="paper gold-frame px-6 py-6" style={{ borderRadius: 2 }}>
        <div className="flex flex-wrap items-start gap-5">
          <Avatar id={selected.id} name={selected.name} photo={state.photos[selected.id]} size={88} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[1.6rem] leading-tight text-[#173D32]" style={{ fontWeight: 600 }}>
              {selected.name}
            </h2>
            <p className="mt-1 text-[0.9rem] text-[#4A463C]">{selected.role}</p>
            <p className="mt-3 text-[0.88rem] leading-relaxed text-[#3D3A32]">
              {t("Selection {ordinal} of three · {remaining} chance(s) left", {
                ordinal: ordinal(selected.selected, lang),
                remaining: selected.remaining,
              })}
            </p>
            <p className="mt-1 text-[0.85rem] text-[#6E6A5E]">
              {selected.dates.length === 0
                ? t("No draw day revealed yet.")
                : t("Draw days: {dates}", {
                    dates: selected.dates.map((d) => formatDateShort(d, lang)).join(" · "),
                  })}
            </p>
          </div>
        </div>
      </div>

      <div>
        <Overline>{t("Fun facts from the team")}</Overline>
        {notes.length === 0 ? (
          <p className="mt-4 text-[0.9rem] text-ivory/60">{t("No notes yet — be the first to add one.")}</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {notes.map((note) => (
              <li key={note.authorName} className="paper gold-frame px-5 py-4" style={{ borderRadius: 2 }}>
                <p className="label text-[#B08F4C] capitalize">{note.authorName}</p>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-[#173D32]">{note.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="paper gold-frame px-6 py-6" style={{ borderRadius: 2 }}>
        <p className="label text-[#B08F4C]">{t("Add a note about {name}", { name: selected.name })}</p>
        {!ready ? (
          <p className="mt-3 text-[0.9rem] text-[#6E6A5E]">{t("Loading…")}</p>
        ) : !name ? (
          <div className="mt-4">
            <p className="mb-4 text-[0.9rem] leading-relaxed text-[#4A463C]">
              {t("Sign in with your Fun Lab PIN to share a fun fact (your name is shown with the note).")}
            </p>
            <FunLabLogin />
          </div>
        ) : isSelf ? (
          <p className="mt-3 text-[0.9rem] text-[#6E6A5E]">
            {t("Pick someone else — colleagues add notes about you here.")}
          </p>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-4 flex flex-col gap-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              rows={4}
              className="w-full border border-[rgba(23,61,50,0.25)] bg-white px-3 py-2 text-[#173D32]"
              style={{ borderRadius: 2 }}
              placeholder={t("A Christmas memory, an inside joke, why they’re on the Nice List…")}
            />
            {error ? (
              <p role="alert" className="text-[0.85rem] text-[#7A1F2B]">
                {t(error)}
              </p>
            ) : null}
            <button type="submit" className="btn btn-dark self-start" disabled={busy}>
              {t("Save note")}
            </button>
            <p className="text-[0.8rem] text-[#6E6A5E]">
              {t("One note per colleague — you can edit yours anytime.")}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ParticipantDetailPanel({
  state,
  selected,
}: {
  state: CampaignState;
  selected: ParticipantStat | null;
}) {
  return (
    <FunLabProvider>
      <PanelBody state={state} selected={selected} />
    </FunLabProvider>
  );
}