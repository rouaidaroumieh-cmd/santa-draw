import { FUN_LAB_ROSTER } from "@/lib/fun-lab-roster";
import type { ParticipantStat } from "@/lib/draw-engine";
import type { CampaignState } from "@/lib/types";

/** Normalise names so Fun Lab PIN names match campaign participants. */
export function normalizeParticipantName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\s+/g, " ");
}

/** Campaign participant id for a Fun Lab voter name, if any. */
export function participantIdForFunLabName(state: CampaignState, funLabName: string): string | null {
  const needle = normalizeParticipantName(funLabName);
  const hit = state.participants.find((p) => normalizeParticipantName(p.name) === needle);
  return hit?.id ?? null;
}

function findStatForRosterName(stats: readonly ParticipantStat[], rosterName: string): ParticipantStat | undefined {
  const norm = normalizeParticipantName(rosterName);
  const exact = stats.find((p) => normalizeParticipantName(p.name) === norm);
  if (exact) return exact;

  if (norm === "yara mezher") {
    return stats.find((p) => {
      const n = normalizeParticipantName(p.name);
      return (n.includes("yara") && n.includes("mezher")) || n === "yara m" || n === "yara-m";
    });
  }
  if (norm === "yara kh") {
    return stats.find((p) => {
      const n = normalizeParticipantName(p.name);
      return (n.includes("yara") && (n.includes(" kh") || n.endsWith(" kh") || n.includes("khalil"))) && !n.includes("mezher");
    });
  }

  return undefined;
}

/**
 * Same people as the participant grid above — exclude only the signed-in Fun Lab name.
 * Merges the Fun Lab roster so labels like “yara mezher” always appear when the colleague is on the grid.
 */
export function hintSubjectChoicesFromStats(
  stats: readonly ParticipantStat[],
  funLabName: string | null,
): { id: string; name: string }[] {
  const selfNorm = funLabName ? normalizeParticipantName(funLabName) : null;
  const byId = new Map<string, { id: string; name: string }>();

  for (const p of stats) {
    if (selfNorm && normalizeParticipantName(p.name) === selfNorm) continue;
    byId.set(p.id, { id: p.id, name: p.name });
  }

  for (const { name: rosterName } of FUN_LAB_ROSTER) {
    if (selfNorm && rosterName === selfNorm) continue;
    const already = [...byId.values()].some((row) => normalizeParticipantName(row.name) === rosterName);
    if (already) continue;

    const stat = findStatForRosterName(stats, rosterName);
    if (!stat) continue;
    if (selfNorm && normalizeParticipantName(stat.name) === selfNorm) continue;
    byId.set(stat.id, { id: stat.id, name: rosterName });
  }

  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

/** @deprecated use hintSubjectChoicesFromStats with the same stats as the grid */
export function hintSubjectChoices(
  state: CampaignState,
  funLabName: string | null,
): { id: string; name: string }[] {
  const stats: ParticipantStat[] = state.participants.map((p) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    selected: 0,
    remaining: 0,
    dates: [],
    completed: false,
  }));
  return hintSubjectChoicesFromStats(stats, funLabName);
}