import { CalendarDay, GameState } from "../../../types/state";
import { Match, MatchEvent } from "../../../types/match";
import { HistoryKey } from "../../../types/team";
import {
  advanceCupIfRoundIsComplete,
  getPenaltyShootoutMatch,
} from "./knockout";
import { advanceMixedCompetitionFromGroups } from "./groupStage";
import { processMatchEvents } from "./matchEvents";
import { updatePlayersAppearances } from "./playerStatistics";
import { updateTeamsStatistics } from "./teamStatistics";
import { simulatePenaltyShootout } from "../simulator";

export interface MatchResultPayload {
  matchId: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
}

interface ProcessMatchResultsProps {
  gameState: GameState;
  payload: MatchResultPayload;
}

function updateDayStatus({
  gameState,
  calendarDay,
}: {
  gameState: GameState;
  calendarDay: CalendarDay;
}): void {
  const areAllMatchesSimulated = calendarDay.matches.every(
    (match) => match.simulated,
  );
  if (areAllMatchesSimulated) gameState.status = "IDLE";
}

export const processMatchResults = ({
  gameState,
  payload,
}: ProcessMatchResultsProps): void => {
  const { matchId, homeGoals, awayGoals, events } = payload;
  const calendarDay = gameState.calendar.find((day) =>
    day.matches.some((match) => match.id === matchId),
  );
  if (!calendarDay) {
    throw new Error(
      `Couldn't find the day in the calendar for the match ${matchId}.`,
    );
  }

  const currentMatch = calendarDay.matches.find(
    (match) => match.id === matchId,
  );
  if (!currentMatch) throw new Error(`Couldn't find the match: ${matchId}.`);
  if (currentMatch.simulated) {
    throw new Error(`Match has already been simulated: ${matchId}.`);
  }

  const homeTeam = gameState.teams[currentMatch.homeTeamId];
  const awayTeam = gameState.teams[currentMatch.awayTeamId];
  const needsPenaltyShootout = getPenaltyShootoutMatch({
    gameState,
    currentMatch,
    homeGoals,
    awayGoals,
  });
  let penaltyShootout: Match["penaltyShootout"];
  if (needsPenaltyShootout) {
    if (!homeTeam || !awayTeam) {
      throw new Error(
        `Could not resolve a penalty shootout for match ${currentMatch.id}: team data is missing.`,
      );
    }
    penaltyShootout = simulatePenaltyShootout({
      homeTeam,
      awayTeam,
      playersMap: gameState.players,
    });
  }

  currentMatch.simulated = true;
  currentMatch.goals.home = homeGoals;
  currentMatch.goals.away = awayGoals;
  if (penaltyShootout) currentMatch.penaltyShootout = penaltyShootout;
  gameState.results.push({ ...currentMatch });

  if (homeTeam && awayTeam) {
    const historyKey =
      `${gameState.season}_${currentMatch.competitionId}` as HistoryKey;
    updateTeamsStatistics({
      gameState,
      competitionId: currentMatch.competitionId,
      stage: currentMatch.stage,
      homeTeam,
      awayTeam,
      homeGoals,
      awayGoals,
    });
    updatePlayersAppearances({
      homeTeam,
      awayTeam,
      events,
      players: gameState.players,
      historyKey,
      season: gameState.season,
      competitionId: currentMatch.competitionId,
    });
    processMatchEvents({
      events,
      players: gameState.players,
      historyKey,
      season: gameState.season,
      competitionId: currentMatch.competitionId,
      homeTeam,
      awayTeam,
    });
  }

  advanceMixedCompetitionFromGroups({ gameState, currentMatch });
  advanceCupIfRoundIsComplete({ gameState, currentMatch });
  updateDayStatus({ gameState, calendarDay });
};

export { getMatchResult, getTeamStatDeltas } from "./teamStatistics";
export type { MatchResultProps } from "./teamStatistics";
export { emptyBaseStatistics } from "./playerStatistics";
export { progressPlayerInjuries } from "./injuries";
