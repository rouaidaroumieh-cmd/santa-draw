/** “Who is Secret Santa for whom?” — public guess ballots (PIN, one locked ballot each). */

import type { FunLabName } from "@/lib/fun-lab-roster";

export const MAX_SANTA_GUESSES = 8;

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
};