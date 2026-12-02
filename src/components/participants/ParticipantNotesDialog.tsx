"use client";

import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import { Overline } from "@/components/Chrome";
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
  const [notes, setNotes] = useState<Note[]>([]);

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
            <Overline>{t("What the team says")}</Overline>
            {notes.length === 0 ? (
              <p className="mt-3 text-[0.9rem] text-[#6E6A5E]">{t("No notes yet for this colleague.")}</p>
            ) : (
              <ul className="mt-3 flex max-h-[min(50vh,320px)] flex-col gap-3 overflow-y-auto pr-1">
                {notes.map((note) => (
                  <li key={note.authorName} className="rounded-sm border border-[rgba(110,106,94,0.22)] bg-[rgba(255,252,245,0.65)] px-4 py-3">
                    <p className="label text-[#B08F4C] capitalize">{note.authorName}</p>
                    <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#173D32]">{note.message}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[0.85rem] text-[#6E6A5E]">
              {t("To add your own note, use the form at the bottom of the page.")}
            </p>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}