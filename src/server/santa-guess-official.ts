import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { campaigns } from "@/db/schema";
import { FUN_LAB_ROSTER, isFunLabName } from "@/lib/fun-lab-roster";
import { isSantaGuessParticipant, type SantaGuessLeaderboardRow, type SantaGuessPair } from "@/lib/santa-guess";
import type { CampaignConfig, SantaGuessOfficial } from "@/lib/types";
import { ROW_ID, type Outcome } from "./campaign";

async function loadConfig(): Promise<CampaignConfig> {
  const [row] = await getDb().select().from(campaigns).where(eq(campaigns.id, ROW_ID));
  if (!row) throw new Error("Campaign config missing.");
  return row.config;
}

async function saveOfficial(patch: SantaGuessOfficial): Promise<SantaGuessOfficial> {
  const db = getDb();
  const config = await loadConfig();
  const next: CampaignConfig = { ...config, santaGuessOfficial: patch };
  await db.update(campaigns).set({ config: next, updatedAt: new Date() }).where(eq(campaigns.id, ROW_ID));
  return patch;
}

export const MAX_OFFICIAL_SANTA_PAIRS = 20;

function fail(error: string, status = 400): Outcome<{ official: SantaGuessOfficial }> {
  return { ok: false, error, status };
}

export function normalizeOfficialPairs(raw: unknown): SantaGuessPair[] {
  if (!Array.isArray(raw)) return [];
  const pairs: SantaGuessPair[] = [];
  const seenPairs = new Set<string>();
  const usedSanta = new Set<string>();
  const usedRecipient = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const santa = typeof row.santa === "string" ? row.santa.trim().toLowerCase() : "";
    const recipient = typeof row.recipient === "string" ? row.recipient.trim().toLowerCase() : "";
    if (!isFunLabName(santa) || !isFunLabName(recipient) || santa === recipient) continue;
    if (!isSantaGuessParticipant(santa) || !isSantaGuessParticipant(recipient)) continue;
    if (usedSanta.has(santa) || usedRecipient.has(recipient)) continue;
    const key = `${santa}\0${recipient}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);
    usedSanta.add(santa);
    usedRecipient.add(recipient);
    pairs.push({ santa, recipient });
    if (pairs.length >= MAX_OFFICIAL_SANTA_PAIRS) break;
  }
  return pairs;
}

function rosterPhoto(name: string): string {
  return FUN_LAB_ROSTER.find((p) => p.name === name)?.photo ?? "/elfs/yann.jpeg";
}

export async function getSantaGuessOfficial(): Promise<SantaGuessOfficial | null> {
  const config = await loadConfig();
  return config.santaGuessOfficial ?? null;
}

export async function setSantaGuessOfficialPairs(
  rawPairs: unknown,
): Promise<Outcome<{ official: SantaGuessOfficial }>> {
  const current = await getSantaGuessOfficial();
  if (current?.locked) {
    return fail("Official answers are locked. Unlock before editing.", 409);
  }
  const pairs = normalizeOfficialPairs(rawPairs);
  const official: SantaGuessOfficial = { pairs, locked: false };
  await saveOfficial(official);
  return { ok: true, official };
}

export async function lockSantaGuessOfficial(): Promise<Outcome<{ official: SantaGuessOfficial }>> {
  const current = await getSantaGuessOfficial();
  if (current?.locked) return fail("Official answers are already locked.", 409);
  const pairs = current?.pairs ?? [];
  if (pairs.length === 0) {
    return fail("Add at least one official pairing before locking.", 400);
  }
  const official: SantaGuessOfficial = {
    pairs,
    locked: true,
    lockedAt: new Date().toISOString(),
  };
  await saveOfficial(official);
  return { ok: true, official };
}

export async function unlockSantaGuessOfficial(): Promise<Outcome<{ official: SantaGuessOfficial }>> {
  const current = await getSantaGuessOfficial();
  if (!current?.locked) return fail("Official answers are not locked.", 400);
  const official: SantaGuessOfficial = {
    pairs: current.pairs,
    locked: false,
    lockedAt: undefined,
  };
  await saveOfficial(official);
  return { ok: true, official };
}

export function scoreSantaGuessBallots(
  ballots: Record<string, { guesses: readonly { santa: string; recipient: string }[] }>,
  official: readonly { santa: string; recipient: string }[],
  rosterPhoto: (name: string) => string,
): SantaGuessLeaderboardRow[] {
  const officialSet = new Set(official.map((p) => `${p.santa}\0${p.recipient}`));
  const rows = Object.entries(ballots)
    .filter(([, ballot]) => ballot.guesses.length > 0)
    .map(([name, ballot]) => {
      const correct = ballot.guesses.filter((g) => officialSet.has(`${g.santa}\0${g.recipient}`)).length;
      return {
        name,
        photo: rosterPhoto(name),
        correct,
        attempted: ballot.guesses.length,
        rank: 0,
      };
    })
    .sort((a, b) => b.correct - a.correct || a.name.localeCompare(b.name));

  let rank = 0;
  let prevScore = -1;
  for (const row of rows) {
    if (row.correct !== prevScore) {
      rank += 1;
      prevScore = row.correct;
    }
    row.rank = rank;
  }
  return rows;
}