"use client";

import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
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

/** Read-only profile + team notes when you click someone in the list. */
export default function ParticipantDetailPanel({
  state,
  selected,
  refreshKey,
}: {
  state: CampaignState;
  selected: ParticipantStat | null;
  refreshKey: number;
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
    if (!selected) {
      setNotes([]);
      return;
    }
    void loadNotes(selected.id);
  }, [selected, loadNotes, refreshKey]);

  if (!selected) {
    return (
      <div className="paper gold-frame px-6 py-8 text-center" style={{ borderRadius: 2 }}>
        <p className="text-[0.95rem] text-[#6E6A5E]">
          {t("Tap a colleague above to see what others have written about them.")}
        </p>
      </div>
    );
  }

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
        <Overline>{t("What the team says")}</Overline>
        {notes.length === 0 ? (
          <p className="mt-4 text-[0.9rem] text-ivory/60">{t("No notes yet for this colleague.")}</p>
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
        <p className="mt-4 text-[0.85rem] text-ivory/55">
          {t("To add your own note, use the form at the bottom of the page.")}
        </p>
      </div>
    </div>
  );
}