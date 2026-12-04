import type { ReelWinner } from "@/components/ReelMachine";
import { DRAW_PLAN, ordinal } from "./dates";
import { SELECTIONS_PER_PARTICIPANT } from "./draw-engine";
import type { Lang } from "./i18n";
import { translate } from "./i18n";
import type { CampaignState } from "./types";

function appearancesUpTo(state: CampaignState, date: string, id: string): number {
  return Object.values(state.results).filter(
    (r) => r.date <= date && r.participantIds.includes(id),
  ).length;
}

/** Most recent revealed draw days strictly before `today` (newest first). */
export function previousRevealedDays(
  state: CampaignState,
  today: string,
  limit = 3,
): { date: string; participantIds: string[] }[] {
  const days = DRAW_PLAN.map((d) => d.date).filter(
    (date) => date < today && Boolean(state.results[date]),
  );
  const picked = limit === undefined ? days : days.slice(-limit);
  return picked
    .reverse()
    .map((date) => ({
      date,
      participantIds: state.results[date]!.participantIds,
    }));
}

/** Every locked draw day in campaign order (newest first). */
export function allRevealedDrawDays(
  state: CampaignState,
): { date: string; participantIds: string[] }[] {
  return DRAW_PLAN.map((d) => d.date)
    .filter((date) => Boolean(state.results[date]))
    .reverse()
    .map((date) => ({
      date,
      participantIds: state.results[date]!.participantIds,
    }));
}

/** The winners of `date` with their selection number and the chances they have left. */
export function buildReelWinners(
  state: CampaignState,
  ids: string[],
  date: string,
  simulation: boolean,
  lang: Lang = "en",
): ReelWinner[] {
  return ids.map((id) => {
    const person = state.participants.find((p) => p.id === id);
    const appearances = appearancesUpTo(state, date, id) + (state.results[date] ? 0 : 1);
    const remaining = Math.max(0, SELECTIONS_PER_PARTICIPANT - appearances);
    return {
      id,
      name: person?.name ?? id,
      photo: state.photos[id],
      selectionLabel: simulation
        ? translate(lang, "Simulation pick")
        : translate(lang, "{ordinal} selection", {
            ordinal: ordinal(Math.min(appearances, SELECTIONS_PER_PARTICIPANT), lang),
          }),
      remainingLabel: simulation
        ? translate(lang, "Not recorded")
        : translate(lang, remaining === 1 ? "1 chance remaining" : "{count} chances remaining", {
            count: remaining,
          }),
    };
  });
}
