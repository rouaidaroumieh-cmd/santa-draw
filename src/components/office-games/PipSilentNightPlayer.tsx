"use client";

import Link from "next/link";
import { useT } from "@/lib/language";
import { PIP_SILENT_NIGHT_PLAY_URL, PIP_SILENT_NIGHT_REPO } from "@/lib/office-games/pip-silent-night";

/** Full-viewport embed for the pixel platformer (served from /public). */
export default function PipSilentNightPlayer() {
  const t = useT();

  return (
    <div className="-mx-5 flex min-h-[min(88vh,900px)] flex-col sm:-mx-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(214,181,109,0.22)] bg-[rgba(9,30,24,0.55)] px-5 py-3">
        <Link href="/games" className="btn btn-ghost text-sm">
          {t("Back to games")}
        </Link>
        <p className="text-center text-[0.85rem] text-ivory/70">
          {t("Keyboard: arrows or WASD · Z/Space jump · X hammer · Esc pause")} ·{" "}
          {t("Nice List leaderboard is shared for the whole office.")}
        </p>
        <a
          href={PIP_SILENT_NIGHT_REPO}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost text-sm"
        >
          {t("View on GitHub")}
        </a>
      </div>
      <iframe
        title={t("Pip and the Silent Night")}
        src={PIP_SILENT_NIGHT_PLAY_URL}
        className="min-h-[min(82vh,820px)] w-full flex-1 border-0 bg-[#0a1628]"
        allow="fullscreen"
      />
    </div>
  );
}