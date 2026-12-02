"use client";

import { useState } from "react";
import {
  WISH_REACTION_EMOJIS,
  flattenWishReactions,
  type WishReactionEmoji,
  type WishReactionGroup,
} from "@/lib/wishes";
import { useT } from "@/lib/language";

type Props = {
  wishId: string;
  reactions: WishReactionGroup[];
  sessionName: string | null;
  onReactionsChange: (reactions: WishReactionGroup[]) => void;
  compact?: boolean;
};

export default function WishReactions({
  wishId,
  reactions,
  sessionName,
  onReactionsChange,
  compact = false,
}: Props) {
  const t = useT();
  const [busyEmoji, setBusyEmoji] = useState<string | null>(null);
  const people = flattenWishReactions(reactions);

  const mine = (emoji: WishReactionEmoji) =>
    sessionName != null &&
    (reactions.find((g) => g.emoji === emoji)?.names.some((n) => n.toLowerCase() === sessionName.toLowerCase()) ??
      false);

  const toggle = async (emoji: WishReactionEmoji) => {
    if (!sessionName) return;
    setBusyEmoji(emoji);
    try {
      const res = await fetch("/api/wishes/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId, emoji }),
      });
      const data = (await res.json().catch(() => null)) as { reactions?: WishReactionGroup[]; error?: string } | null;
      if (res.ok && data?.reactions) onReactionsChange(data.reactions);
    } finally {
      setBusyEmoji(null);
    }
  };

  return (
    <div className={`mt-3 flex flex-col gap-2.5 ${compact ? "gap-1.5" : ""}`}>
      {sessionName ? (
        <p className="text-[0.78rem] text-[#6E6A5E]">
          {t("Reacting as")} <span className="capitalize text-[#173D32]" style={{ fontWeight: 600 }}>{sessionName}</span>
        </p>
      ) : (
        <p className="text-[0.8rem] text-[#6E6A5E]">{t("Unlock with your PIN above to add a reaction.")}</p>
      )}

      <p className={`text-[#6E6A5E] ${compact ? "text-[0.72rem]" : "text-[0.76rem]"}`}>
        {t("Love it · laugh · money bag · flying cash · Christmas cheer — or broken heart, thumbs down, or angry.")}
      </p>

      {sessionName ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("Add a reaction")}>
          {WISH_REACTION_EMOJIS.map((emoji) => {
            const active = mine(emoji);
            return (
              <button
                key={emoji}
                type="button"
                title={t("Tap to react — tap again to remove")}
                disabled={busyEmoji === emoji}
                onClick={() => void toggle(emoji)}
                className={`min-h-9 min-w-9 border px-1.5 text-[1.1rem] leading-none transition-colors ${
                  active
                    ? "border-[#173D32] bg-[rgba(23,61,50,0.12)] ring-1 ring-[#B08F4C]"
                    : "border-transparent bg-[rgba(23,61,50,0.06)] hover:border-[rgba(23,61,50,0.25)]"
                }`}
                style={{ borderRadius: 2 }}
                aria-pressed={active}
              >
                {emoji}
              </button>
            );
          })}
        </div>
      ) : null}

      <div>
        <p className="label text-[#6E6A5E]">{t("Who reacted")}</p>
        {people.length > 0 ? (
          <ul className={`mt-1.5 flex flex-col gap-1 ${compact ? "text-[0.78rem]" : "text-[0.85rem]"}`}>
            {people.map((row) => (
              <li
                key={`${row.name}-${row.emoji}`}
                className="flex items-center gap-2 text-[#173D32]"
                style={{ fontWeight: 500 }}
              >
                <span className="text-[1.05rem] leading-none" aria-hidden>
                  {row.emoji}
                </span>
                <span className="capitalize">{row.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-1.5 text-[#6E6A5E] ${compact ? "text-[0.75rem]" : "text-[0.8rem]"}`}>
            {t("No reactions yet.")}
          </p>
        )}
      </div>
    </div>
  );
}