"use client";

import Link from "next/link";
import { useT } from "@/lib/language";

/** Games hub teaser — click opens the full-screen player route. */
export default function PipSilentNightWidget() {
  const t = useT();

  return (
    <Link
      href="/games/pip-silent-night"
      className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      <article
        className="paper gold-frame flex flex-col gap-4 overflow-hidden px-5 py-6 transition-shadow group-hover:shadow-[0_12px_40px_rgba(23,61,50,0.18)]"
        style={{ borderRadius: 2 }}
      >
        <div
          className="relative aspect-[16/10] w-full overflow-hidden border border-[rgba(23,61,50,0.2)]"
          style={{
            borderRadius: 2,
            background:
              "linear-gradient(180deg, #1a3a5c 0%, #0d2620 55%, #173D32 100%), repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.04) 3px, rgba(255,255,255,0.04) 6px)",
          }}
          aria-hidden
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
            <p
              className="text-[clamp(1.4rem,4vw,2rem)] tracking-wide text-[#E8F4FF]"
              style={{ fontFamily: "var(--font-display)", textShadow: "2px 2px 0 #173D32" }}
            >
              PIP
            </p>
            <p className="label text-gold">{t("Arcade")}</p>
            <span className="mt-2 inline-flex items-center gap-2 rounded-sm border border-gold/50 bg-[rgba(214,181,109,0.15)] px-3 py-1.5 text-[0.8rem] text-ivory group-hover:bg-[rgba(214,181,109,0.28)]">
              {t("Play in full screen")}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-2 w-2 bg-[#B08F4C]"
                style={{ opacity: 0.5 + i * 0.2 }}
              />
            ))}
          </div>
        </div>
        <div className="h-1.5 w-16 bg-[#1a3a5c]" aria-hidden />
        <h2 className="text-[1.35rem] leading-snug text-[#173D32]" style={{ fontWeight: 600 }}>
          {t("Pip and the Silent Night")}
        </h2>
        <p className="flex-1 text-[0.95rem] leading-relaxed text-[#3D3A30]">
          {t("Pixel platformer — Pip the elf must rescue Santa through three Christmas levels.")}
        </p>
        <p className="text-[0.85rem] text-[#6E6A5E]">
          {t("3 levels · keyboard")} · {t("~15 min")}
        </p>
      </article>
    </Link>
  );
}