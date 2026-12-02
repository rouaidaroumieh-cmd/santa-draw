/** “Who is Secret Santa for whom?” — one locked ballot each (not a daily game). */

import type { FunLabName } from "@/lib/fun-lab-roster";

/** Last campaign day to add or edit guesses in Fun Lab (inclusive). */
export const SANTA_GUESS_SUBMIT_UNTIL = "2026-12-19";
/** Public wall + menu link from this date. */
export const SANTA_GUESS_PUBLIC_PAGE_OPEN = "2026-12-21";

export const MAX_SANTA_GUESSES = 8;

type GuessLike = { santa: string; recipient: string };

/** Names already used as giver / receiver on this ballot. */
export function usedSantaNames(guesses: readonly GuessLike[]): Set<string> {
  return new Set(guesses.map((g) => g.santa));
}

export function usedRecipientNames(guesses: readonly GuessLike[]): Set<string> {
  return new Set(guesses.map((g) => g.recipient));
}

export function isSantaGuessFunLabOpen(today: string): boolean {
  if (!today) return true;
  return today <= SANTA_GUESS_SUBMIT_UNTIL;
}

export function isSantaGuessPageOpen(today: string): boolean {
  return Boolean(today) && today >= SANTA_GUESS_PUBLIC_PAGE_OPEN;
}

export type SantaGuessPair = {
  santa: FunLabName;
  recipient: FunLabName;
};

export type SantaGuessBallot = {
  guesses: SantaGuessPair[];
  finished: boolean;
};

export type SantaGuessPublicRow = {
  name: string;
  photo: string;
  guesses: SantaGuessPair[];
  finished: boolean;
};

export type SantaGuessPublicResults = {
  /** Finished ballots only — shown on the public results page. */
  guessers: SantaGuessPublicRow[];
  /** How many finished / 20 */
  finishedCount: number;
  /** Popular pairs among finished ballots. */
  pairTally: { santa: string; recipient: string; count: number }[];
  locked?: boolean;
  opensOn?: string;
};