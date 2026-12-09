import COMPETITIONS from "../../../data/competitions";
import { GameState } from "../../../types/state";
import { Match } from "../../../types/match";
import { simulatePenaltyShootout } from "../simulator";
import {
  addDaysToDate,
  addMatchesToCalendar,
  createKnockoutMatch,
} from "./matchFactory";

export function getPenaltyShootoutMatch({
  gameState,
  currentMatch,
  homeGoals,
  awayGoals,
}: {
  gameState: GameState;
  currentMatch: Match;
  homeGoals: number;
  awayGoals: number;
}): Match | null {
  const competition = COMPETITIONS.find(
    (candidate) => candidate.id === currentMatch.competitionId,
  );
  if (
    competition?.rules.knockoutTieBreak !== "penaltyShootout" ||
    currentMatch.stage === "group"
  ) {
    return null;
  }

  const isMixedKnockout = competition.rules.format === "mixed";
  if (isMixedKnockout && currentMatch.stage !== "knockout") return null;

  const competitionMatches = gameState.calendar
    .flatMap((day) => day.matches)
    .filter(
      (match) =>
        match.competitionId === currentMatch.competitionId &&
        (!isMixedKnockout || match.stage === "knockout"),
    );
  const firstKnockoutRound = isMixedKnockout
    ? Math.min(...competitionMatches.map((match) => match.round))
    : 1;
  const isSingleGameFinal =
    isMixedKnockout &&
    currentMatch.isFinal === true &&
    competition.rules.finalIsSingleGame;
  const gamesPerTie = isSingleGameFinal
    ? 1
    : (competition.rules.knockoutGamesPerRound ?? 1);
  let tieHomeGoals = homeGoals;
  let tieAwayGoals = awayGoals;

  if (gamesPerTie === 2) {
    const tieStartRound =
      firstKnockoutRound +
      Math.floor((currentMatch.round - firstKnockoutRound) / gamesPerTie) *
        gamesPerTie;
    if (currentMatch.round !== tieStartRound + gamesPerTie - 1) return null;

    const firstLeg = competitionMatches.find(
      (match) =>
        match.round === tieStartRound &&
        match.homeTeamId === currentMatch.awayTeamId &&
        match.awayTeamId === currentMatch.homeTeamId,
    );
    if (!firstLeg) {
      throw new Error(
        `Could not find the first leg for knockout match ${currentMatch.id}.`,
      );
    }

    tieHomeGoals += firstLeg.goals.away;
    tieAwayGoals += firstLeg.goals.home;
  }

  return tieHomeGoals === tieAwayGoals ? currentMatch : null;
}

function getKnockoutWinner(match: Match): string {
  if (match.penaltyShootout) {
    if (match.penaltyShootout.home === match.penaltyShootout.away) {
      throw new Error(
        `Knockout match ${match.id} has a tied penalty shootout.`,
      );
    }

    return match.penaltyShootout.home > match.penaltyShootout.away
      ? match.homeTeamId
      : match.awayTeamId;
  }

  if (match.goals.home !== match.goals.away) {
    return match.goals.home > match.goals.away
      ? match.homeTeamId
      : match.awayTeamId;
  }

  throw new Error(
    `Knockout match ${match.id} is tied without a completed penalty shootout.`,
  );
}

export function advanceCupIfRoundIsComplete({
  gameState,
  currentMatch,
}: {
  gameState: GameState;
  currentMatch: Match;
}): void {
  const competition = COMPETITIONS.find(
    (candidate) => candidate.id === currentMatch.competitionId,
  );
  const isMixedKnockout = currentMatch.stage === "knockout";
  if (
    !competition ||
    (competition.rules.format !== "cup" && !isMixedKnockout) ||
    currentMatch.stage === "group"
  ) {
    return;
  }

  const configuredGamesPerTie = competition.rules.knockoutGamesPerRound || 1;
  const isSingleGameFinal =
    isMixedKnockout &&
    currentMatch.isFinal === true &&
    competition.rules.finalIsSingleGame;
  const gamesPerTie = isSingleGameFinal ? 1 : configuredGamesPerTie;
  const competitionMatches = gameState.calendar
    .flatMap((day) => day.matches)
    .filter((match) => match.competitionId === currentMatch.competitionId);
  const firstKnockoutRound = isMixedKnockout
    ? Math.min(
        ...competitionMatches
          .filter((match) => match.stage === "knockout")
          .map((match) => match.round),
      )
    : 1;
  const phaseStartRound = isSingleGameFinal
    ? currentMatch.round
    : firstKnockoutRound +
      Math.floor(
        (currentMatch.round - firstKnockoutRound) / configuredGamesPerTie,
      ) *
        configuredGamesPerTie;
  const phaseEndRound = phaseStartRound + gamesPerTie - 1;
  if (currentMatch.round !== phaseEndRound) return;

  const phaseMatches = competitionMatches.filter(
    (match) =>
      match.round >= phaseStartRound &&
      match.round <= phaseEndRound &&
      (!isMixedKnockout || match.stage === "knockout"),
  );
  if (
    phaseMatches.length === 0 ||
    phaseMatches.some((match) => !match.simulated)
  ) {
    return;
  }

  const nextRoundStart = phaseEndRound + 1;
  if (competitionMatches.some((match) => match.round >= nextRoundStart)) {
    return;
  }

  const firstLegMatches = phaseMatches.filter(
    (match) => match.round === phaseStartRound,
  );
  const winners = firstLegMatches.map((firstLeg) => {
    if (gamesPerTie === 1) {
      return getKnockoutWinner(firstLeg);
    }

    const returnLeg = phaseMatches.find(
      (match) =>
        match.round === phaseEndRound &&
        match.homeTeamId === firstLeg.awayTeamId &&
        match.awayTeamId === firstLeg.homeTeamId,
    );
    if (!returnLeg) {
      throw new Error(
        `Could not find the return leg for knockout match ${firstLeg.id}.`,
      );
    }

    const aggregateHomeGoals = firstLeg.goals.home + returnLeg.goals.away;
    const aggregateAwayGoals = firstLeg.goals.away + returnLeg.goals.home;
    if (aggregateHomeGoals !== aggregateAwayGoals) {
      return aggregateHomeGoals > aggregateAwayGoals
        ? firstLeg.homeTeamId
        : firstLeg.awayTeamId;
    }
    return getKnockoutWinner(returnLeg);
  });

  if (winners.length < 2) return;
  const lastPhaseDate = phaseMatches.reduce(
    (latest, match) => (match.date > latest ? match.date : latest),
    phaseMatches[0].date,
  );
  const nextMatches: Match[] = [];
  const isFinal =
    isMixedKnockout &&
    competition.rules.finalIsSingleGame &&
    winners.length === 2;
  const nextGamesPerTie = isFinal ? 1 : configuredGamesPerTie;
  for (let index = 0; index < winners.length; index += 2) {
    const homeTeamId = winners[index];
    const awayTeamId = winners[index + 1];
    if (!awayTeamId) break;
    const nextPhaseStartDays = isMixedKnockout ? 7 : 1;
    const firstLegDate = addDaysToDate(lastPhaseDate, nextPhaseStartDays);
    nextMatches.push(
      createKnockoutMatch({
        competitionId: currentMatch.competitionId,
        homeTeamId,
        awayTeamId,
        round: nextRoundStart,
        date: firstLegDate,
        ...(isMixedKnockout ? { stage: "knockout" as const } : {}),
        ...(isFinal ? { isFinal: true } : {}),
      }),
    );
    if (nextGamesPerTie === 2) {
      nextMatches.push(
        createKnockoutMatch({
          competitionId: currentMatch.competitionId,
          homeTeamId: awayTeamId,
          awayTeamId: homeTeamId,
          round: nextRoundStart + 1,
          date: addDaysToDate(
            lastPhaseDate,
            isMixedKnockout ? nextPhaseStartDays + 7 : 2,
          ),
          ...(isMixedKnockout ? { stage: "knockout" as const } : {}),
          ...(isFinal ? { isFinal: true } : {}),
        }),
      );
    }
  }

  addMatchesToCalendar(gameState.calendar, nextMatches);
  const competitionState = gameState.competitions.find(
    (state) => state.id === currentMatch.competitionId,
  );
  competitionState?.matches.push(
    ...Array.from({ length: nextGamesPerTie }, (_, index) =>
      nextMatches.filter((match) => match.round === nextRoundStart + index),
    ),
  );
}
