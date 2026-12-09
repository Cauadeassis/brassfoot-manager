import COMPETITIONS from "../../../data/competitions";
import { GameState } from "../../../types/state";
import { Match } from "../../../types/match";
import {
  addDaysToDate,
  addMatchesToCalendar,
  createKnockoutMatch,
} from "./matchFactory";

type Standing = GameState["competitions"][number]["standings"][number];

const compareStandings = (first: Standing, second: Standing): number => {
  if (second.points !== first.points) return second.points - first.points;
  const firstGoalDifference = first.goalsFor - first.goalsAgainst;
  const secondGoalDifference = second.goalsFor - second.goalsAgainst;
  if (secondGoalDifference !== firstGoalDifference) {
    return secondGoalDifference - firstGoalDifference;
  }
  if (second.goalsFor !== first.goalsFor) {
    return second.goalsFor - first.goalsFor;
  }
  if (second.wins !== first.wins) return second.wins - first.wins;
  return first.teamId.localeCompare(second.teamId);
};

function getMixedKnockoutQualifiers({
  standings,
  maximumTeams,
}: {
  standings: Standing[];
  maximumTeams: number;
}): string[] {
  const groups = new Map<string, Standing[]>();
  standings.forEach((standing) => {
    if (!standing.groupId) return;
    const group = groups.get(standing.groupId) ?? [];
    group.push(standing);
    groups.set(standing.groupId, group);
  });

  const rankedGroups = [...groups.entries()]
    .sort(([firstId], [secondId]) => firstId.localeCompare(secondId))
    .map(([, group]) => group.slice().sort(compareStandings));
  const rankedCandidates = rankedGroups.flatMap((group) =>
    group.map((standing, index) => ({
      standing,
      groupPosition: index,
    })),
  );
  const maxTeams = Math.min(maximumTeams, rankedCandidates.length);
  let knockoutTeams = 1;
  while (knockoutTeams * 2 <= maxTeams) knockoutTeams *= 2;
  if (knockoutTeams < 2) return [];

  const candidatesByPosition = rankedCandidates.sort((first, second) => {
    if (first.groupPosition !== second.groupPosition) {
      return first.groupPosition - second.groupPosition;
    }

    const firstGames = Math.max(first.standing.matchesPlayed, 1);
    const secondGames = Math.max(second.standing.matchesPlayed, 1);
    const firstPointsPerGame = first.standing.points / firstGames;
    const secondPointsPerGame = second.standing.points / secondGames;
    if (secondPointsPerGame !== firstPointsPerGame) {
      return secondPointsPerGame - firstPointsPerGame;
    }

    const firstGoalDifferencePerGame =
      (first.standing.goalsFor - first.standing.goalsAgainst) / firstGames;
    const secondGoalDifferencePerGame =
      (second.standing.goalsFor - second.standing.goalsAgainst) / secondGames;
    if (secondGoalDifferencePerGame !== firstGoalDifferencePerGame) {
      return secondGoalDifferencePerGame - firstGoalDifferencePerGame;
    }

    const firstGoalsPerGame = first.standing.goalsFor / firstGames;
    const secondGoalsPerGame = second.standing.goalsFor / secondGames;
    if (secondGoalsPerGame !== firstGoalsPerGame) {
      return secondGoalsPerGame - firstGoalsPerGame;
    }
    return first.standing.teamId.localeCompare(second.standing.teamId);
  });

  return candidatesByPosition
    .slice(0, knockoutTeams)
    .map(({ standing }) => standing.teamId);
}

export function advanceMixedCompetitionFromGroups({
  gameState,
  currentMatch,
}: {
  gameState: GameState;
  currentMatch: Match;
}): void {
  if (currentMatch.stage !== "group") return;
  const competition = COMPETITIONS.find(
    (candidate) => candidate.id === currentMatch.competitionId,
  );
  const competitionState = gameState.competitions.find(
    (state) => state.id === currentMatch.competitionId,
  );
  const maximumTeams = competition?.rules.knockoutTeams;
  if (!competition || !competitionState || !maximumTeams) return;

  const competitionMatches = gameState.calendar
    .flatMap((day) => day.matches)
    .filter((match) => match.competitionId === currentMatch.competitionId);
  const groupMatches = competitionMatches.filter(
    (match) => match.stage === "group",
  );
  if (
    groupMatches.length === 0 ||
    groupMatches.some((match) => !match.simulated) ||
    competitionMatches.some((match) => match.stage === "knockout")
  ) {
    return;
  }

  const qualifiedTeamIds = getMixedKnockoutQualifiers({
    standings: competitionState.standings,
    maximumTeams,
  });
  if (qualifiedTeamIds.length < 2) return;

  const firstKnockoutRound =
    Math.max(...groupMatches.map((match) => match.round)) + 1;
  const groupStageEndDate = groupMatches.reduce(
    (latest, match) => (match.date > latest ? match.date : latest),
    groupMatches[0].date,
  );
  const gamesPerTie = competition.rules.knockoutGamesPerRound || 1;
  const firstLegMatches: Match[] = [];

  for (let index = 0; index < qualifiedTeamIds.length / 2; index += 1) {
    const homeTeamId = qualifiedTeamIds[index];
    const awayTeamId = qualifiedTeamIds[qualifiedTeamIds.length - index - 1];
    firstLegMatches.push(
      createKnockoutMatch({
        competitionId: currentMatch.competitionId,
        homeTeamId,
        awayTeamId,
        round: firstKnockoutRound,
        date: addDaysToDate(groupStageEndDate, 7),
        stage: "knockout",
      }),
    );
  }

  const knockoutMatches = [...firstLegMatches];
  if (gamesPerTie === 2) {
    knockoutMatches.push(
      ...firstLegMatches.map((match) =>
        createKnockoutMatch({
          competitionId: currentMatch.competitionId,
          homeTeamId: match.awayTeamId,
          awayTeamId: match.homeTeamId,
          round: firstKnockoutRound + 1,
          date: addDaysToDate(groupStageEndDate, 14),
          stage: "knockout",
        }),
      ),
    );
  }

  addMatchesToCalendar(gameState.calendar, knockoutMatches);
  competitionState.matches.push(
    ...Array.from({ length: gamesPerTie }, (_, index) =>
      knockoutMatches.filter(
        (match) => match.round === firstKnockoutRound + index,
      ),
    ),
  );
}
