"use client";

import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import { Overline } from "@/components/Chrome";
import type { ParticipantStat } from "@/lib/draw-engine";
import { formatDateShort, ordinal } from "@/lib/dates";
import type { Lang } from "@/lib/i18n";
import { useLang, useT } from "@/lib/language";
import { removeParticipantNote, useIsAdmin } from "@/lib/store";
import type { CampaignState } from "@/lib/types";

type Note = {
  subjectId: string;
  authorName: string;
  message: string;
  updatedAt: string;
};

/** Popup: profile + what others wrote (read-only). */
export default function ParticipantNotesDialog({
  state,
  selected,
  open,
  refreshKey,
  onClose,
}: {
  state: CampaignState;
  selected: ParticipantStat | null;
  open: boolean;
  refreshKey: number;
  onClose: () => void;
}) {
  const t = useT();
  const lang: Lang = useLang();
  const isAdmin = useIsAdmin();
  const [notes, setNotes] = useState<Note[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  const loadNotes = useCallback(async (subjectId: string) => {
    const res = await fetch(`/api/participants/notes?subject=${encodeURIComponent(subjectId)}`, {
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { notes?: Note[] } | null;
    setNotes(data?.notes ?? []);
  }, []);

  useEffect(() => {
    if (!open || !selected) {
      setNotes([]);
      return;
    }
    void loadNotes(selected.id);
  }, [open, selected, loadNotes, refreshKey]);

  const removeNote = async (authorName: string) => {
    if (!selected || removing) return;
    setRemoving(authorName);
    const res = await removeParticipantNote(selected.id, authorName);
    if (!res.ok) {
      /* keep dialog open; optional: could surface toast */
    } else if (selected) {
      await loadNotes(selected.id);
    }
    setRemoving(null);
  };

  return (
    <Dialog
      open={open && !!selected}
      onClose={onClose}
      eyebrow={selected?.role ?? ""}
      title={selected?.name ?? ""}
      actions={
        <button type="button" className="btn btn-dark" onClick={onClose}>
          {t("Close")}
        </button>
      }
    >
      {selected ? (
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <Avatar id={selected.id} name={selected.name} photo={state.photos[selected.id]} size={72} />
            <div className="min-w-0 flex-1 text-[0.88rem] leading-relaxed text-[#4A463C]">
              <p>
                {t("Selection {ordinal} of three · {remaining} chance(s) left", {
                  ordinal: ordinal(selected.selected, lang),
                  remaining: selected.remaining,
                })}
              </p>
              <p className="mt-1 text-[#6E6A5E]">
                {selected.dates.length === 0
                  ? t("No draw day revealed yet.")
                  : t("Draw days: {dates}", {
                      dates: selected.dates.map((d) => formatDateShort(d, lang)).join(" · "),
                    })}
              </p>
            </div>
          </div>

          <div className="rule-solid pt-4">
            <Overline>{t("What colleagues shared")}</Overline>
            {notes.length === 0 ? (
              <p className="mt-3 text-[0.9rem] text-[#6E6A5E]">{t("No hints yet for this colleague.")}</p>
            ) : (
              <ul className="mt-3 flex max-h-[min(50vh,320px)] flex-col gap-3 overflow-y-auto pr-1">
                {notes.map((note) => (
                  <li key={note.authorName} className="rounded-sm border border-[rgba(110,106,94,0.22)] bg-[rgba(255,252,245,0.65)] px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="label text-[#173D32] capitalize">{note.authorName}</p>
                      {isAdmin ? (
                        <button
                          type="button"
                          className="label text-[0.65rem] text-[#7A1F2B] underline underline-offset-2 hover:text-[#A33444] disabled:opacity-50"
                          disabled={removing === note.authorName}
                          onClick={() => void removeNote(note.authorName)}
                        >
                          {t("Delete")}
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#173D32]">{note.message}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[0.85rem] text-[#6E6A5E]">
              {t("To add your own hint, use the form at the bottom of the page.")}
            </p>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}