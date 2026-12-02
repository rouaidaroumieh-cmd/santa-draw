"use client";

import { useCallback, useEffect, useState } from "react";
import { Overline } from "@/components/Chrome";
import { listParticipantNotesAdmin, removeParticipantNote } from "@/lib/store";
import { useT } from "@/lib/language";
import type { CampaignState } from "@/lib/types";

type Note = {
  subjectId: string;
  authorName: string;
  message: string;
  updatedAt: string;
};

/** Organiser only: remove colleague fun facts from the Participants page. */
export default function ParticipantNotesModeration({ state }: { state: CampaignState }) {
  const t = useT();
  const [notes, setNotes] = useState<Note[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subjectName = (id: string) => state.participants.find((p) => p.id === id)?.name ?? id;

  const loadNotes = useCallback(async () => {
    const res = await listParticipantNotesAdmin();
    if (res.ok) setNotes(res.notes);
    else setError(t(res.error));
  }, [t]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const remove = async (note: Note) => {
    const key = `${note.subjectId}:${note.authorName}`;
    setBusy(key);
    setError(null);
    const res = await removeParticipantNote(note.subjectId, note.authorName);
    if (!res.ok) setError(t(res.error ?? "Could not remove the note."));
    await loadNotes();
    setBusy(null);
  };

  return (
    <div>
      <Overline>{t("Participant notes")}</Overline>
      <div className="paper gold-frame mt-6 px-6 py-7 sm:px-8" style={{ borderRadius: 2 }}>
        <p className="text-[0.92rem] leading-relaxed text-[#4A463C]">
          {t("Hints for Secret Santas on the Participants page. Remove any note that should not stay public.")}
        </p>

        {notes.length === 0 ? (
          <p className="mt-6 text-[0.92rem] text-[#6E6A5E]">{t("No participant notes yet.")}</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {notes.map((note) => {
              const key = `${note.subjectId}:${note.authorName}`;
              return (
                <li key={key} className="border border-[rgba(23,61,50,0.2)] px-4 py-4" style={{ borderRadius: 2 }}>
                  <p className="label text-[#5C4A1F]">
                    {subjectName(note.subjectId)} · <span className="capitalize">{note.authorName}</span>
                  </p>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-[#173D32]">“{note.message}”</p>
                  <div className="mt-4">
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busy === key}
                      onClick={() => void remove(note)}
                    >
                      {t("Delete")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {error ? (
          <p role="alert" className="mt-5 text-[0.9rem] text-[#7A1F2B]">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}