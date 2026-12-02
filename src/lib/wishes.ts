/** Festive reactions on the wish wall — one toggle per (wish, person, emoji). */

export const WISH_REACTION_EMOJIS = ["❤️", "🎄", "⭐", "🎅", "🎁", "✨"] as const;
export type WishReactionEmoji = (typeof WISH_REACTION_EMOJIS)[number];

export function isWishReactionEmoji(value: string): value is WishReactionEmoji {
  return (WISH_REACTION_EMOJIS as readonly string[]).includes(value);
}

export type WishReactionGroup = {
  emoji: WishReactionEmoji;
  names: string[];
};

export const WISH_REACTOR_STORAGE_KEY = "santa-wish-reactor";