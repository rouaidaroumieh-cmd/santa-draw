"use client";

import { useState } from "react";
import { WISH_REACTION_EMOJIS, type WishReactionEmoji, type WishReactionGroup } from "@/lib/wishes";
import { useT } from "@/lib/language";

type Props = {
  wishId: string;
  reactions: WishReactionGroup[];
  reactor: string;
  onReactionsChange: (reactions: WishReactionGroup[]) => void;
  onNeedReactor: () => void;
  compact?: boolean;
};

export default function WishReactions({
  wishId,
  reactions,
  reactor,
  onReactionsChange,
  onNeedReactor,
  compact = false,
}: Props) {
  const t = useT();
  const [busyEmoji, setBusyEmoji] = useState<string | null>(null);

  const mine = (emoji: WishReactionEmoji) =>
    reactions.find((g) => g.emoji === emoji)?.names.some((n) => n.toLowerCase() === reactor.toLowerCase()) ?? false;

  const toggle = async (emoji: WishReactionEmoji) => {
    if (!reactor) {
      onNeedReactor();
      return;
    }
    setBusyEmoji(emoji);
    try {
      const res = await fetch("/api/wishes/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId, reactor, emoji }),
      });
      const data = (await res.json().catch(() => null)) as { reactions?: WishReactionGroup[]; error?: string } | null;
      if (res.ok && data?.reactions) onReactionsChange(data.reactions);
    } finally {
      setBusyEmoji(null);
    }
  };

  return (
    <div className={`mt-3 flex flex-col gap-2 ${compact ? "gap-1.5" : ""}`}>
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

      {reactions.length > 0 ? (
        <ul className={`flex flex-col gap-1.5 ${compact ? "text-[0.78rem]" : "text-[0.82rem]"}`}>
          {reactions.map((group) => (
            <li key={group.emoji} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[#4A463C]">
              <span className="text-[1rem] leading-none" aria-hidden>
                {group.emoji}
              </span>
              <span className="capitalize" style={{ fontWeight: 500 }}>
                {group.names.join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`text-[#6E6A5E] ${compact ? "text-[0.75rem]" : "text-[0.8rem]"}`}>{t("No reactions yet.")}</p>
      )}
    </div>
  );
}