import { HistoryKey, TeamStatistics } from "../../../types/team";
import { CompetitionId } from "../../../types/competition";
import { Match, Result } from "../../../types/match";
import { GameState } from "../../../types/state";
import { Team } from "../../../types/team";

const MATCH_RESULT_MAPPING: Record<Result, Partial<TeamStatistics>> = {
  win: { wins: 1, points: 3 },
  draw: { draws: 1, points: 1 },
  defeat: { losses: 1 },
};
const TEAM_STATISTIC_KEYS: (keyof TeamStatistics)[] = [
  "points",
  "wins",
  "draws",
  "losses",
  "goalsFor",
  "goalsAgainst",
  "matchesPlayed",
];

export interface MatchResultProps {
  scoredGoals: number;
  concededGoals: number;
}

export const getMatchResult = ({
  scoredGoals,
  concededGoals,
}: MatchResultProps): Result => {
  if (scoredGoals === concededGoals) return "draw";
  return scoredGoals > concededGoals ? "win" : "defeat";
};

export const getTeamStatDeltas = ({
  goalsFor,
  goalsAgainst,
}: {
  goalsFor: number;
  goalsAgainst: number;
}): Partial<TeamStatistics> => {
  const result = getMatchResult({
    scoredGoals: goalsFor,
    concededGoals: goalsAgainst,
  });
  return {
    matchesPlayed: 1,
    goalsFor,
    goalsAgainst,
    ...MATCH_RESULT_MAPPING[result],
  };
};

function initTeamHistory(team: Team, historyKey: HistoryKey): void {
  if (!team.history[historyKey]) {
    team.history[historyKey] = {
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      matchesPlayed: 0,
    };
  }
}

function applyTeamStatDeltas(
  statistics: TeamStatistics,
  deltas: Partial<TeamStatistics>,
): void {
  TEAM_STATISTIC_KEYS.forEach((key) => {
    const value = deltas[key];
    if (value !== undefined) statistics[key] += value;
  });
}

export function updateTeamsStatistics({
  gameState,
  competitionId,
  stage,
  homeTeam,
  awayTeam,
  homeGoals,
  awayGoals,
}: {
  gameState: GameState;
  competitionId: CompetitionId;
  stage?: Match["stage"];
  homeTeam: Team;
  awayTeam: Team;
  homeGoals: number;
  awayGoals: number;
}): void {
  const homeDeltas = getTeamStatDeltas({
    goalsFor: homeGoals,
    goalsAgainst: awayGoals,
  });
  const awayDeltas = getTeamStatDeltas({
    goalsFor: awayGoals,
    goalsAgainst: homeGoals,
  });
  const historyKey = `${gameState.season}_${competitionId}` as HistoryKey;
  const competitionState = gameState.competitions.find(
    (competition) => competition.id === competitionId,
  );

  if (competitionState && stage !== "knockout") {
    const homeStanding = competitionState.standings.find(
      (standing) => standing.teamId === homeTeam.id,
    );
    const awayStanding = competitionState.standings.find(
      (standing) => standing.teamId === awayTeam.id,
    );

    if (homeStanding && awayStanding) {
      applyTeamStatDeltas(homeStanding, homeDeltas);
      applyTeamStatDeltas(awayStanding, awayDeltas);
    }
  }

  initTeamHistory(homeTeam, historyKey);
  initTeamHistory(awayTeam, historyKey);
  const homeHistory = homeTeam.history[historyKey];
  const awayHistory = awayTeam.history[historyKey];
  if (!homeHistory || !awayHistory) {
    throw new Error(`Could not initialize team history for ${historyKey}.`);
  }
  applyTeamStatDeltas(homeHistory, homeDeltas);
  applyTeamStatDeltas(awayHistory, awayDeltas);
}
