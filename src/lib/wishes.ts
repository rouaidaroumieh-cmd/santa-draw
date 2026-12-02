/** Festive reactions on the wish wall — one toggle per (wish, person, emoji). */

export const WISH_REACTION_EMOJIS = ["❤️", "👍", "🎄", "🎁", "💰", "💸", "😂", "💔", "👎", "😠"] as const;
export type WishReactionEmoji = (typeof WISH_REACTION_EMOJIS)[number];

export function isWishReactionEmoji(value: string): value is WishReactionEmoji {
  return (WISH_REACTION_EMOJIS as readonly string[]).includes(value);
}

export type WishReactionGroup = {
  emoji: WishReactionEmoji;
  names: string[];
};

export type WishReactionPerson = {
  name: string;
  emoji: WishReactionEmoji;
};

/** One row per person per emoji — for “who reacted with what” lists. */
export function flattenWishReactions(groups: WishReactionGroup[]): WishReactionPerson[] {
  const out: WishReactionPerson[] = [];
  for (const group of groups) {
    for (const name of group.names) out.push({ name, emoji: group.emoji });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name) || a.emoji.localeCompare(b.emoji));
}