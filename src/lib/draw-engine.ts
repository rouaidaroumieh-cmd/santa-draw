/**
 * The draw engine.
 *
 * MATHEMATICAL CONTRACT (non-negotiable):
 *   20 participants × 3 selections = 60 selections
 *   the working days of DRAW_PLAN, with their planned winners, add up to 60
 *   • each participant appears exactly 3 times, on 3 different dates
 *   • no participant appears twice on the same date
 *   • no weekend dates, ever
 *
 * The complete schedule is generated BEFORE the first draw, validated by
 * `validateSchedule()`, and stored. The reveal animation is purely cosmetic —
 * winners are always taken from the pre-generated, validated schedule.
 */
import { DRAW_PLAN, getEligibleDates, isEligibleDate, winnersOn } from "./dates";
import { randomInt, shuffle, weightedPick } from "./random";
import type { CampaignState, DaySchedule, ValidationResult } from "./types";

export const PARTICIPANT_COUNT = 20;
export const SELECTIONS_PER_PARTICIPANT = 3;
export const DRAW_DAY_COUNT = DRAW_PLAN.length; // 17 working days
export const TOTAL_SELECTIONS = PARTICIPANT_COUNT * SELECTIONS_PER_PARTICIPANT; // 60

/**
 * Organiser exceptions: the last date on which a participant may be drawn.
 * p01 is Yann — all three draws on or before 15 December (never on the 16th).
 */
export const PARTICIPANT_DEADLINES: Readonly<Record<string, string>> = {
  p01: "2026-12-15",
};

/** Index of each draw day in the campaign (for spacing rules). */
const ELIGIBLE_DATE_INDEX = new Map(getEligibleDates().map((d, i) => [d, i]));

function eligibleDateIndex(date: string): number {
  const idx = ELIGIBLE_DATE_INDEX.get(date);
  if (idx === undefined) throw new Error(`Unknown draw date ${date}`);
  return idx;
}

/**
 * Gap in draw-day indices between two appearances of the same person.
 * 3 ⇒ at least two other draw days between (avoids back-to-back or “two days apart”).
 */
const TARGET_APPEARANCE_INDEX_GAP = 3;
const MIN_APPEARANCE_INDEX_GAP = 2;
const PREFERRED_APPEARANCE_INDEX_GAP = 5;

function appearancesUsed(remaining: ReadonlyMap<string, number>, id: string): number {
  return SELECTIONS_PER_PARTICIPANT - (remaining.get(id) ?? 0);
}

/** Working draw days from `fromDate` through `throughDate` (inclusive). */
function eligibleDrawDaysThrough(fromDate: string, throughDate: string): number {
  return getEligibleDates().filter((d) => d >= fromDate && d <= throughDate).length;
}

/** Lowest draw count among participants who still have selections left. */
function fairnessMinUsed(remaining: ReadonlyMap<string, number>, participantIds: readonly string[]): number {
  let min = SELECTIONS_PER_PARTICIPANT;
  for (const id of participantIds) {
    const left = remaining.get(id) ?? 0;
    if (left <= 0) continue;
    min = Math.min(min, appearancesUsed(remaining, id));
  }
  return min;
}

/* ------------------------------------------------------------------ */
/* Schedule generation                                                 */
/* ------------------------------------------------------------------ */

/**
 * Builds a complete, valid, randomised schedule.
 *
 * Strategy: weighted greedy dealing with a restart-on-dead-end loop.
 * Fairness: nobody is drawn for their (k+1)th time until every participant
 * still in the pool has been drawn at least k times. Yann (p01) must finish
 * all three draws on or before 15 December (`PARTICIPANT_DEADLINES`), and
 * appearances are spread across draw days when the pool allows.
 */
export function generateSchedule(participantIds: readonly string[]): DaySchedule[] {
  if (participantIds.length !== PARTICIPANT_COUNT) {
    throw new Error(`Schedule requires exactly ${PARTICIPANT_COUNT} participants.`);
  }
  const dates = getEligibleDates();
  if (dates.length !== DRAW_DAY_COUNT) {
    throw new Error(`Schedule requires exactly ${DRAW_DAY_COUNT} eligible dates.`);
  }

  for (let attempt = 0; attempt < 1500; attempt++) {
    const schedule = tryBuildSchedule(participantIds, dates);
    if (schedule) {
      const check = validateSchedule(schedule, participantIds);
      if (
        check.ok &&
        respectsDeadlines(schedule) &&
        respectsAppearanceFairness(schedule, participantIds) &&
        scheduleRespectsAppearanceSpacing(schedule, MIN_APPEARANCE_INDEX_GAP)
      ) {
        return schedule;
      }
    }
  }
  throw new Error("Could not build a valid schedule after 1500 attempts.");
}

/** Same person cannot appear again within `minIndexGap` draw-day indices (when enforced). */
export function scheduleRespectsAppearanceSpacing(
  schedule: readonly DaySchedule[],
  minIndexGap: number,
): boolean {
  const last = new Map<string, number>();
  for (const day of schedule) {
    const idx = eligibleDateIndex(day.date);
    for (const id of day.participantIds) {
      const prev = last.get(id);
      if (prev !== undefined && idx - prev < minIndexGap) return false;
      last.set(id, idx);
    }
  }
  return true;
}

function suffixRespectsAppearanceSpacing(
  suffix: readonly DaySchedule[],
  lastDrawIndex: ReadonlyMap<string, number>,
  minIndexGap: number,
): boolean {
  const last = new Map(lastDrawIndex);
  for (const day of suffix) {
    const idx = eligibleDateIndex(day.date);
    for (const id of day.participantIds) {
      const prev = last.get(id);
      if (prev !== undefined && idx - prev < minIndexGap) return false;
      last.set(id, idx);
    }
  }
  return true;
}

function appearanceSpacingWeight(lastIndex: number | undefined, dayIndex: number): number {
  if (lastIndex === undefined) return 1;
  const gap = dayIndex - lastIndex;
  if (gap < MIN_APPEARANCE_INDEX_GAP) return 0.08;
  if (gap < TARGET_APPEARANCE_INDEX_GAP) return 0.2 + gap * 0.15;
  if (gap >= PREFERRED_APPEARANCE_INDEX_GAP) return 1.35;
  return 0.55 + gap * 0.12;
}

export function respectsDeadlines(schedule: DaySchedule[]): boolean {
  return schedule.every((day) =>
    day.participantIds.every((id) => {
      const deadline = PARTICIPANT_DEADLINES[id];
      return deadline === undefined || day.date <= deadline;
    }),
  );
}

function replayAppearanceFairness(
  schedule: DaySchedule[],
  participantIds: readonly string[],
  remaining: Map<string, number>,
): boolean {
  for (const day of schedule) {
    for (const id of day.participantIds) {
      const minUsed = fairnessMinUsed(remaining, participantIds);
      if (appearancesUsed(remaining, id) !== minUsed) return false;
      remaining.set(id, (remaining.get(id) ?? 0) - 1);
    }
  }
  return true;
}

/** No one is drawn again while another participant still waits for an earlier appearance. */
export function respectsAppearanceFairness(
  schedule: DaySchedule[],
  participantIds: readonly string[],
): boolean {
  const remaining = new Map<string, number>();
  for (const id of participantIds) remaining.set(id, SELECTIONS_PER_PARTICIPANT);
  return replayAppearanceFairness(schedule, participantIds, remaining);
}

type BuildState = {
  remaining: Map<string, number>;
  recent: Set<string>;
  lastDrawIndex: Map<string, number>;
};

function newBuildState(participantIds: readonly string[]): BuildState {
  return {
    remaining: new Map(participantIds.map((id) => [id, SELECTIONS_PER_PARTICIPANT])),
    recent: new Set(),
    lastDrawIndex: new Map(),
  };
}

function cloneBuildState(state: BuildState): BuildState {
  return {
    remaining: new Map(state.remaining),
    recent: new Set(state.recent),
    lastDrawIndex: new Map(state.lastDrawIndex),
  };
}

function buildScheduleSegment(
  participantIds: readonly string[],
  dates: readonly string[],
  state: BuildState,
): DaySchedule[] | null {
  const { remaining, recent } = state;
  const schedule: DaySchedule[] = [];

  for (const date of dates) {
    const dayIndex = eligibleDateIndex(date);
    const picked: string[] = [];
    const usedToday = new Set<string>();

    for (let slot = 0; slot < winnersOn(date); slot++) {
      const minUsed = fairnessMinUsed(remaining, participantIds);
      let minGap = TARGET_APPEARANCE_INDEX_GAP;
      let chosen: string | null = null;

      for (let relax = 0; relax < 3 && !chosen; relax++) {
        const pool: string[] = [];
        const weights: number[] = [];
        for (const id of participantIds) {
          const left = remaining.get(id) ?? 0;
          if (left <= 0 || usedToday.has(id)) continue;
          if (appearancesUsed(remaining, id) !== minUsed) continue;
          const deadline = PARTICIPANT_DEADLINES[id];
          if (deadline !== undefined && date > deadline) continue;
          const lastIdx = state.lastDrawIndex.get(id);
          if (lastIdx !== undefined && dayIndex - lastIdx < minGap) continue;
          pool.push(id);
          let w = left * left;
          if (recent.has(id)) w *= 0.12;
          w *= appearanceSpacingWeight(lastIdx, dayIndex);
          if (deadline !== undefined) {
            const daysLeft = eligibleDrawDaysThrough(date, deadline);
            if (daysLeft < left) continue;
            if (daysLeft <= left) w *= 8;
            else if (daysLeft <= left + 1) w *= 3;
          }
          weights.push(w);
        }
        if (pool.length === 0) {
          minGap = Math.max(MIN_APPEARANCE_INDEX_GAP, minGap - 1);
          continue;
        }
        chosen = weightedPick(pool, weights);
      }

      if (!chosen) return null;
      picked.push(chosen);
      usedToday.add(chosen);
      remaining.set(chosen, (remaining.get(chosen) ?? 0) - 1);
    }

    recent.clear();
    for (const id of picked) {
      recent.add(id);
      state.lastDrawIndex.set(id, dayIndex);
    }
    schedule.push({ date, participantIds: picked });
  }

  return schedule;
}

function tryBuildSchedule(
  participantIds: readonly string[],
  dates: readonly string[],
): DaySchedule[] | null {
  const state = newBuildState(participantIds);
  const schedule = buildScheduleSegment(participantIds, dates, state);
  if (!schedule) return null;
  for (const id of participantIds) {
    if ((state.remaining.get(id) ?? 0) !== 0) return null;
  }
  return schedule;
}

/**
 * Locked draws are sacred: revealed days come only from `results` in the database
 * (never from a new random roll). Only unrevealed days are rebuilt.
 */
function buildPrefixFromResults(
  participantIds: readonly string[],
  results: Record<string, { participantIds: string[] }>,
): { prefix: DaySchedule[]; stateAfterPrefix: BuildState } | null {
  const dates = getEligibleDates();
  const revealed = new Set(Object.keys(results));
  const prefix: DaySchedule[] = [];
  const state = newBuildState(participantIds);

  for (const date of dates) {
    if (!revealed.has(date)) break;
    const fromResult = results[date]?.participantIds;
    if (!fromResult) return null;
    const ids = fromResult;
    if (!ids || ids.length !== winnersOn(date)) return null;
    const dayIndex = eligibleDateIndex(date);
    for (const id of ids) {
      if (!participantIds.includes(id)) return null;
      const left = state.remaining.get(id) ?? 0;
      if (left <= 0) return null;
      state.remaining.set(id, left - 1);
    }
    state.recent.clear();
    for (const id of ids) {
      state.recent.add(id);
      state.lastDrawIndex.set(id, dayIndex);
    }
    prefix.push({ date, participantIds: [...ids] });
  }

  return { prefix, stateAfterPrefix: state };
}

function acceptRepairedSchedule(
  prefix: DaySchedule[],
  suffix: DaySchedule[],
  trial: BuildState,
  participantIds: readonly string[],
  remainingAfterPrefix: ReadonlyMap<string, number>,
  lastDrawIndexAfterPrefix: ReadonlyMap<string, number>,
): DaySchedule[] | null {
  for (const id of participantIds) {
    if ((trial.remaining.get(id) ?? 0) !== 0) return null;
  }
  const combined = [...prefix, ...suffix];
  const check = validateSchedule(combined, participantIds);
  if (!check.ok || !respectsDeadlines(combined)) return null;
  if (!scheduleSuffixFairFromRemaining(suffix, participantIds, remainingAfterPrefix)) return null;
  if (!suffixRespectsAppearanceSpacing(suffix, lastDrawIndexAfterPrefix, MIN_APPEARANCE_INDEX_GAP)) {
    return null;
  }
  return combined;
}

const REPAIR_TAIL_ATTEMPTS = 4000;

export function repairScheduleTail(
  participantIds: readonly string[],
  _schedule: DaySchedule[],
  results: Record<string, { participantIds: string[] }>,
): DaySchedule[] | null {
  const prefixResult = buildPrefixFromResults(participantIds, results);
  if (!prefixResult) return null;

  const { prefix, stateAfterPrefix } = prefixResult;
  const remainingSnapshot = new Map(stateAfterPrefix.remaining);
  const lastDrawSnapshot = new Map(stateAfterPrefix.lastDrawIndex);
  const suffixDates = getEligibleDates().filter((d) => !results[d]);

  for (let attempt = 0; attempt < REPAIR_TAIL_ATTEMPTS; attempt++) {
    const trial = cloneBuildState(stateAfterPrefix);
    const order =
      attempt > 0 && attempt % 7 === 0 ? shuffle([...participantIds]) : participantIds;
    const suffix = buildScheduleSegment(order, suffixDates, trial);
    if (!suffix) continue;
    const combined = acceptRepairedSchedule(
      prefix,
      suffix,
      trial,
      participantIds,
      remainingSnapshot,
      lastDrawSnapshot,
    );
    if (combined) return combined;
  }
  return null;
}

/** Locked draws in `results` must match the stored schedule for those dates. */
export function scheduleMatchesLockedResults(
  schedule: DaySchedule[],
  results: Record<string, { participantIds: string[] }>,
): boolean {
  for (const [date, row] of Object.entries(results)) {
    const day = schedule.find((d) => d.date === date);
    if (!day) return false;
    const planned = day.participantIds;
    const actual = row.participantIds;
    if (planned.length !== actual.length) return false;
    for (let i = 0; i < planned.length; i++) {
      if (planned[i] !== actual[i]) return false;
    }
  }
  return true;
}

/** Align stored schedule entries with what is already locked in `draw_results`. */
export function syncSchedulePrefixFromResults(
  schedule: DaySchedule[],
  results: Record<string, { participantIds: string[] }>,
): DaySchedule[] {
  return schedule.map((day) => {
    const locked = results[day.date];
    if (!locked) return day;
    return { ...day, participantIds: [...locked.participantIds] };
  });
}

/**
 * Remaining selections per participant after replaying locked draws in calendar order.
 * Returns null if results are incomplete or invalid for the revealed prefix.
 */
export function remainingAfterRevealedResults(
  results: Record<string, { participantIds: string[] }>,
  participantIds: readonly string[],
): Map<string, number> | null {
  const remaining = new Map(participantIds.map((id) => [id, SELECTIONS_PER_PARTICIPANT]));
  for (const date of getEligibleDates()) {
    const row = results[date];
    if (!row) break;
    const expected = winnersOn(date);
    if (row.participantIds.length !== expected) return null;
    for (const id of row.participantIds) {
      if (!participantIds.includes(id)) return null;
      const left = remaining.get(id) ?? 0;
      if (left <= 0) return null;
      remaining.set(id, left - 1);
    }
  }
  return remaining;
}

/** Whether upcoming days honour min-appearance fairness given who has already been drawn. */
export function scheduleSuffixFairFromRemaining(
  suffix: readonly DaySchedule[],
  participantIds: readonly string[],
  remainingAfterPrefix: ReadonlyMap<string, number>,
): boolean {
  const remaining = new Map(remainingAfterPrefix);
  return replayAppearanceFairness([...suffix], participantIds, remaining);
}

/** True when locked results imply the stored upcoming days should be rebuilt. */
export function lockedScheduleTailNeedsRepair(
  schedule: DaySchedule[],
  results: Record<string, { participantIds: string[] }>,
  participantIds: readonly string[],
): boolean {
  const structural = validateSchedule(schedule, participantIds);
  if (!structural.ok || !respectsDeadlines(schedule)) return true;
  if (!scheduleMatchesLockedResults(schedule, results)) return true;
  const remaining = remainingAfterRevealedResults(results, participantIds);
  if (!remaining) return true;
  const suffix = schedule.filter((d) => !results[d.date]);
  if (!scheduleSuffixFairFromRemaining(suffix, participantIds, remaining)) return true;
  const lastDraw = new Map<string, number>();
  for (const date of getEligibleDates()) {
    const row = results[date];
    if (!row) break;
    const idx = eligibleDateIndex(date);
    for (const id of row.participantIds) lastDraw.set(id, idx);
  }
  return !suffixRespectsAppearanceSpacing(suffix, lastDraw, MIN_APPEARANCE_INDEX_GAP);
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Full structural validation of a generated or imported schedule. */
export function validateSchedule(
  schedule: DaySchedule[],
  participantIds: readonly string[],
): ValidationResult {
  const errors: string[] = [];
  const validIds = new Set(participantIds);
  const expectedDates = getEligibleDates();

  if (participantIds.length !== PARTICIPANT_COUNT) {
    errors.push(`Expected ${PARTICIPANT_COUNT} participants, found ${participantIds.length}.`);
  }
  if (new Set(participantIds).size !== participantIds.length) {
    errors.push("Participant ids must be unique.");
  }
  if (schedule.length !== DRAW_DAY_COUNT) {
    errors.push(`Expected ${DRAW_DAY_COUNT} draw days, found ${schedule.length}.`);
  }

  const dates = schedule.map((d) => d.date);
  if (new Set(dates).size !== dates.length) errors.push("Duplicate dates in schedule.");
  for (const expected of expectedDates) {
    if (!dates.includes(expected)) errors.push(`Missing eligible date ${expected}.`);
  }
  for (const date of dates) {
    if (!isEligibleDate(date)) errors.push(`Date ${date} is not an eligible working day.`);
    if (!expectedDates.includes(date)) errors.push(`Date ${date} is outside the campaign window.`);
  }

  const counts = new Map<string, number>();
  for (const day of schedule) {
    const expectedWinners = winnersOn(day.date);
    if (day.participantIds.length !== expectedWinners) {
      errors.push(`${day.date}: expected ${expectedWinners} winners, found ${day.participantIds.length}.`);
      continue;
    }
    const seen = new Set<string>();
    for (const id of day.participantIds) {
      if (!validIds.has(id)) errors.push(`${day.date}: unknown participant "${id}".`);
      if (seen.has(id)) errors.push(`${day.date}: participant "${id}" selected twice on the same day.`);
      seen.add(id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }

  for (const id of participantIds) {
    const c = counts.get(id) ?? 0;
    if (c !== SELECTIONS_PER_PARTICIPANT) {
      errors.push(`Participant "${id}" has ${c} selections, expected ${SELECTIONS_PER_PARTICIPANT}.`);
    }
  }

  const total = schedule.reduce((sum, d) => sum + d.participantIds.length, 0);
  if (total !== TOTAL_SELECTIONS) {
    errors.push(`Total selections ${total} does not equal ${TOTAL_SELECTIONS}.`);
  }

  return { ok: errors.length === 0, errors };
}

/** Validates a single reveal before it is written to storage. */
export function validateSelection(
  state: CampaignState,
  date: string,
  winnerIds: readonly string[],
): ValidationResult {
  const errors: string[] = [];

  if (!isEligibleDate(date)) errors.push(`${date} is not an eligible working day (weekends are excluded).`);
  if (state.results[date]) errors.push(`The draw for ${date} has already been completed and locked.`);
  const expectedWinners = winnersOn(date);
  if (winnerIds.length !== expectedWinners) {
    errors.push(`A draw on ${date} must reveal exactly ${expectedWinners} names.`);
  }

  const seen = new Set<string>();
  const known = new Set(state.participants.map((p) => p.id));
  for (const id of winnerIds) {
    if (seen.has(id)) errors.push("The same person cannot be drawn twice on the same day.");
    seen.add(id);
    if (!known.has(id)) errors.push(`Unknown participant "${id}".`);
  }

  const used = selectionCounts(state);
  for (const id of winnerIds) {
    if ((used.get(id) ?? 0) >= SELECTIONS_PER_PARTICIPANT) {
      errors.push(`Participant "${id}" has already used all ${SELECTIONS_PER_PARTICIPANT} selections.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

/* ------------------------------------------------------------------ */
/* Derived statistics                                                  */
/* ------------------------------------------------------------------ */

/** How many completed selections each participant has already used. */
export function selectionCounts(state: CampaignState): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of state.participants) counts.set(p.id, 0);
  for (const result of Object.values(state.results)) {
    for (const id of result.participantIds) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** The dates on which a participant has already been revealed. */
export function selectionDates(state: CampaignState, participantId: string): string[] {
  return Object.values(state.results)
    .filter((r) => r.participantIds.includes(participantId))
    .map((r) => r.date)
    .sort();
}

export interface ParticipantStat {
  id: string;
  name: string;
  role: string;
  selected: number;
  remaining: number;
  dates: string[];
  completed: boolean;
}

export function participantStats(state: CampaignState): ParticipantStat[] {
  const counts = selectionCounts(state);
  return state.participants.map((p) => {
    const selected = counts.get(p.id) ?? 0;
    return {
      id: p.id,
      name: p.name,
      role: p.role,
      selected,
      remaining: SELECTIONS_PER_PARTICIPANT - selected,
      dates: selectionDates(state, p.id),
      completed: selected >= SELECTIONS_PER_PARTICIPANT,
    };
  });
}

export interface CampaignStats {
  totalParticipants: number;
  totalDrawDays: number;
  totalSelections: number;
  completedSelections: number;
  completedDays: number;
  remainingDays: number;
  completedParticipants: number;
  remainingEmployeeSelections: number;
  percent: number;
}

export function campaignStats(state: CampaignState): CampaignStats {
  const completedDays = Object.keys(state.results).length;
  const completedSelections = Object.values(state.results).reduce(
    (sum, r) => sum + r.participantIds.length,
    0,
  );
  const stats = participantStats(state);
  return {
    totalParticipants: state.participants.length,
    totalDrawDays: DRAW_DAY_COUNT,
    totalSelections: TOTAL_SELECTIONS,
    completedSelections,
    completedDays,
    remainingDays: DRAW_DAY_COUNT - completedDays,
    completedParticipants: stats.filter((s) => s.completed).length,
    remainingEmployeeSelections: TOTAL_SELECTIONS - completedSelections,
    percent: Math.round((completedSelections / TOTAL_SELECTIONS) * 100),
  };
}
