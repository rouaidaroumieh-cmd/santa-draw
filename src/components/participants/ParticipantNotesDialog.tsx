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
  onNotesChanged,
}: {
  state: CampaignState;
  selected: ParticipantStat | null;
  open: boolean;
  refreshKey: number;
  onClose: () => void;
  onNotesChanged?: () => void;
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
    if (res.ok && selected) {
      await loadNotes(selected.id);
      onNotesChanged?.();
    }
    setRemoving(null);
  };

  return (
    <Dialog
      open={open && !!selected}
      onClose={onClose}
      scrollable
      eyebrow={selected?.role ?? ""}
      title={selected?.name ?? ""}
      actions={
        <button type="button" className="btn btn-dark" onClick={onClose}>
          {t("Close")}
        </button>
      }
    >
      {selected ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex shrink-0 items-start gap-3">
            <Avatar id={selected.id} name={selected.name} photo={state.photos[selected.id]} size={56} />
            <div className="min-w-0 flex-1 text-[0.85rem] leading-snug text-[#4A463C]">
              <p>
                {t("Selection {ordinal} of three · {remaining} chance(s) left", {
                  ordinal: ordinal(selected.selected, lang),
                  remaining: selected.remaining,
                })}
              </p>
              <p className="mt-0.5 text-[#6E6A5E]">
                {selected.dates.length === 0
                  ? t("No draw day revealed yet.")
                  : t("Draw days: {dates}", {
                      dates: selected.dates.map((d) => formatDateShort(d, lang)).join(" · "),
                    })}
              </p>
            </div>
          </div>

          <div className="shrink-0 pt-1">
            <Overline>{t("What colleagues shared")}</Overline>
          </div>

          {notes.length === 0 ? (
            <p className="shrink-0 text-[0.9rem] text-[#6E6A5E]">{t("No hints yet for this colleague.")}</p>
          ) : (
            <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain pr-0.5">
              {notes.map((note) => (
                <li
                  key={note.authorName}
                  className="rounded-sm border border-[rgba(110,106,94,0.22)] bg-[rgba(255,252,245,0.65)] px-3 py-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="label text-[0.72rem] text-[#173D32] capitalize">{note.authorName}</p>
                    {isAdmin ? (
                      <button
                        type="button"
                        className="label shrink-0 text-[0.6rem] text-[#7A1F2B] underline underline-offset-2 hover:text-[#A33444] disabled:opacity-50"
                        disabled={removing === note.authorName}
                        onClick={() => void removeNote(note.authorName)}
                      >
                        {t("Delete")}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[0.95rem] leading-snug text-[#173D32]">{note.message}</p>
                </li>
              ))}
            </ul>
          )}

          <p className="shrink-0 pt-1 text-[0.8rem] leading-snug text-[#6E6A5E]">
            {t("To add your own hint, use the form at the bottom of the page.")}
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}