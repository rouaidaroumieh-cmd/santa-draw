import {
  DAILY_RIDDLES,
  getCalendarSurprise,
  getDailyQuotes,
  getDailyRiddle,
  type DailyQuotes,
  type DailyRiddle,
  type CalendarSurprise,
} from "@/lib/daily-engagement-content";
import { FUN_LAB_NAMES, type FunLabName } from "@/lib/fun-lab-roster";
import { getCampaignToday } from "@/server/campaign";

/** Correct option id per draw day — kept server-side so riddles stay fair. */
const RIDDLE_ANSWERS: Record<string, string> = Object.fromEntries(
  DAILY_RIDDLES.map((riddle) => {
    // Answers are chosen so the correct option alternates and stays unpredictable in the bundle.
    const answers: Record<string, string> = {
      "2026-11-30": "b",
      "2026-12-01": "a",
      "2026-12-02": "b",
      "2026-12-03": "b",
      "2026-12-04": "b",
      "2026-12-07": "b",
      "2026-12-08": "b",
      "2026-12-09": "b",
      "2026-12-10": "a",
      "2026-12-11": "b",
      "2026-12-14": "a",
      "2026-12-15": "b",
      "2026-12-16": "a",
      "2026-12-17": "a",
      "2026-12-18": "a",
      "2026-12-21": "b",
      "2026-12-22": "b",
    };
    return [riddle.date, answers[riddle.date] ?? "b"];
  }),
);

export type DailyRiddleBallot = { date: string; choice: string; correct: boolean };

export type QuoteOfDayBallot = { date: string; quoteId: string };

export type SecretSantaAssignment = { assignee: FunLabName; revealedAt: string };

export function isRiddleAnswerCorrect(date: string, choice: string): boolean {
  return RIDDLE_ANSWERS[date] === choice;
}

export function publicRiddleForDate(date: string): DailyRiddle | null {
  return getDailyRiddle(date) ?? null;
}

export function publicQuotesForDate(date: string): DailyQuotes | null {
  return getDailyQuotes(date) ?? null;
}

export function publicSurpriseForDate(date: string): CalendarSurprise | null {
  return getCalendarSurprise(date) ?? null;
}

export async function resolveEngagementToday(): Promise<string> {
  return getCampaignToday();
}

/** Stable lightweight Secret Santa: each giver gets one recipient, never themselves. */
export function deriveSecretSantaTarget(giver: FunLabName): FunLabName {
  const names = [...FUN_LAB_NAMES].sort((a, b) => a.localeCompare(b));
  const index = names.indexOf(giver);
  if (index < 0) return names[0]!;
  const offset = 7; // coprime step on 20 names
  let target = names[(index + offset) % names.length]!;
  if (target === giver) {
    target = names[(index + offset + 1) % names.length]!;
  }
  return target;
}

export function asDailyRiddleBallot(value: unknown): DailyRiddleBallot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.date !== "string" || typeof obj.choice !== "string") return null;
  const correct = obj.correct === true;
  return { date: obj.date, choice: obj.choice, correct };
}

export function asQuoteBallot(value: unknown): QuoteOfDayBallot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.date !== "string" || typeof obj.quoteId !== "string") return null;
  return { date: obj.date, quoteId: obj.quoteId };
}

export function asSecretSantaAssignment(value: unknown): SecretSantaAssignment | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.assignee !== "string" || typeof obj.revealedAt !== "string") return null;
  const assignee = obj.assignee.trim().toLowerCase();
  if (!(FUN_LAB_NAMES as readonly string[]).includes(assignee)) return null;
  return { assignee: assignee as FunLabName, revealedAt: obj.revealedAt };
}