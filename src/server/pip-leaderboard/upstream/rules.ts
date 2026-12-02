/** Synced with vendor/pip-leaderboard/rules.mjs (pip-and-the-silent-night). */

export const SCORE = {
  gift: 500,
  enemy: 100,
  dust: 10,
  ticketClosed: 1000,
  ticketBreached: -250,
  noHit: 2000,
  underParPerSecond: 20,
  boss: 3000,
  respawn: -500,
};

export const LEVEL_RULES: Record<
  string,
  { name: string; parSeconds: number; gifts: number; tickets: number; enemies: number; dust: number }
> = {
  "1": { name: "Peppermint Woods", parSeconds: 120, gifts: 8, tickets: 4, enemies: 60, dust: 400 },
  "2": { name: "Frostbite Caverns", parSeconds: 150, gifts: 8, tickets: 5, enemies: 60, dust: 400 },
  "3": { name: "Humbug Keep", parSeconds: 180, gifts: 7, tickets: 16, enemies: 60, dust: 400 },
};

export const BONUS_DUST_PER_LEVEL = 60 + 50 + 50 + 60 + 40;
export const LEVEL_IDS = Object.keys(LEVEL_RULES);
export const MIN_SPLIT_SHARE = 0.25;

export function minSplitMs(levelId: string): number {
  const r = LEVEL_RULES[levelId];
  return r ? Math.ceil(r.parSeconds * 1000 * MIN_SPLIT_SHARE) : Number.POSITIVE_INFINITY;
}

export function underParBonus(levelId: string, splitMs: number): number {
  const par = LEVEL_RULES[levelId]!.parSeconds * 1000;
  return splitMs < par ? Math.floor((par - splitMs) / 1000) * SCORE.underParPerSecond : 0;
}

export function maxLevelScore(levelId: string, splitMs: number): number {
  const r = LEVEL_RULES[levelId]!;
  return (
    r.gifts * SCORE.gift +
    r.tickets * SCORE.ticketClosed +
    r.enemies * SCORE.enemy +
    r.dust * SCORE.dust +
    BONUS_DUST_PER_LEVEL * SCORE.dust +
    SCORE.boss +
    SCORE.noHit +
    underParBonus(levelId, splitMs)
  );
}

export function maxRunScore(splits: Record<string, number>): number {
  let total = 0;
  for (const [id, ms] of Object.entries(splits)) {
    if (LEVEL_RULES[id]) total += maxLevelScore(id, ms);
  }
  return total;
}