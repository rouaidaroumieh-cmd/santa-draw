"use client";

import { FUN_LAB_ROSTER } from "@/lib/fun-lab-roster";
import { useT } from "@/lib/language";
import { useFunLab } from "./FunLabContext";

/** Lightweight Secret Santa: one random colleague to spoil (never yourself). */
export default function SecretSantaDemo() {
  const t = useT();
  const { vote, state } = useFunLab();
  const assignment = state.mine.secretSanta;
  const locked = Boolean(assignment);
  const assignee = assignment?.assignee;
  const photo = assignee ? FUN_LAB_ROSTER.find((p) => p.name === assignee)?.photo : undefined;

  return (
    <div className="paper gold-frame flex flex-col gap-5 px-6 py-7" style={{ borderRadius: 2 }}>
      <div>
        <p className="label text-[#B08F4C]">{t("Light Secret Santa")}</p>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#4A463C]">
          {t(
            "Tap once to see one colleague to treat this season. It stays private on your screen — we never show everyone’s matches on the home page.",
          )}
        </p>
      </div>

      {locked && assignee ? (
        <div className="flex items-center gap-4 border border-[rgba(23,61,50,0.2)] bg-[rgba(23,61,50,0.06)] px-4 py-4" style={{ borderRadius: 2 }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-16 w-16 rounded-full object-cover" />
          ) : null}
          <div>
            <p className="label text-[#B08F4C]">{t("Your match")}</p>
            <p className="mt-1 font-display text-[1.35rem] capitalize text-[#173D32]">{assignee}</p>
            <p className="mt-1 text-[0.82rem] text-[#6E6A5E]">
              {t("Keep it fun — small gifts, kind words, or a surprise coffee.")}
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-dark self-start"
          onClick={() => void vote("secret-santa", true)}
        >
          {t("Reveal my Secret Santa")}
        </button>
      )}

      {locked ? (
        <p className="text-[0.82rem] text-[#6E6A5E]">{t("This match is locked — one reveal only.")}</p>
      ) : null}
    </div>
  );
}