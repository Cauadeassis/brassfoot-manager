import COMPETITIONS from "../data/competitions";
import {
  Competition,
  CompetitionId,
  CompetitionState,
} from "../types/competition";
import { Team } from "../types/team";
import { isEligible } from "./generators/eligibility";

type QualifiedTeamIds = Partial<Record<CompetitionId, string[]>>;

function compareTeamStrength(first: Team, second: Team): number {
  if (second.rankingScore !== first.rankingScore) {
    return second.rankingScore - first.rankingScore;
  }
  if (second.overall !== first.overall) {
    return second.overall - first.overall;
  }
  return first.id.localeCompare(second.id);
}

function compareStandings(
  first: CompetitionState["standings"][number],
  second: CompetitionState["standings"][number],
): number {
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
}

function isLeagueQualifiedCompetition(
  competition: Competition | undefined,
): boolean {
  return (
    competition?.rules.format === "mixed" &&
    competition.input?.some((source) => {
      const sourceCompetition = COMPETITIONS.find(({ id }) => id === source.id);
      return (
        sourceCompetition?.eligibility.teamType ===
          competition.eligibility.teamType &&
        sourceCompetition.rules.format === "league"
      );
    }) === true
  );
}

export function getInitialQualifiedTeamIds(teams: Team[]): QualifiedTeamIds {
  const qualifiedTeamIds: QualifiedTeamIds = {};

  COMPETITIONS.filter(
    (competition) =>
      competition.eligibility.teamType === "national" &&
      competition.rules.format === "league" &&
      competition.input?.length === 0,
  ).forEach((competition) => {
    qualifiedTeamIds[competition.id] = teams
      .filter((team) =>
        isEligible({ team, eligibility: competition.eligibility }),
      )
      .map((team) => team.id);
  });

  COMPETITIONS.filter(
    (competition) =>
      competition.eligibility.teamType === "club" &&
      isLeagueQualifiedCompetition(competition),
  ).forEach((competition) => {
    const participants = new Set<string>();

    competition.input?.forEach((source) => {
      const sourceCompetition = COMPETITIONS.find(({ id }) => id === source.id);
      if (!sourceCompetition) return;

      teams
        .filter((team) =>
          isEligible({
            team,
            eligibility: sourceCompetition.eligibility,
          }),
        )
        .sort(compareTeamStrength)
        .slice(0, source.slots)
        .forEach((team) => participants.add(team.id));
    });

    qualifiedTeamIds[competition.id] = [...participants];
  });

  return qualifiedTeamIds;
}

export function getNextSeasonQualifiedTeamIds({
  competitions,
  teams,
}: {
  competitions: CompetitionState[];
  teams: Record<string, Team>;
}): QualifiedTeamIds {
  const statesById = new Map(
    competitions.map((competition) => [competition.id, competition]),
  );
  const qualifiedTeamIds: QualifiedTeamIds = {};

  COMPETITIONS.forEach((sourceCompetition) => {
    const sourceState = statesById.get(sourceCompetition.id);
    if (!sourceState || !sourceCompetition.output) return;

    sourceCompetition.output.forEach((target) => {
      const targetCompetition = COMPETITIONS.find(({ id }) => id === target.id);
      if (!isLeagueQualifiedCompetition(targetCompetition)) return;
      if (
        !targetCompetition?.input?.some(
          (source) => source.id === sourceCompetition.id,
        )
      ) {
        return;
      }

      const participants = qualifiedTeamIds[target.id] ?? [];
      const participantIds = new Set(participants);
      sourceState.standings
        .slice()
        .sort(compareStandings)
        .slice(0, target.slots)
        .forEach((standing) => {
          const team = teams[standing.teamId];
          if (
            team &&
            isEligible({
              team,
              eligibility: targetCompetition.eligibility,
            }) &&
            !participantIds.has(team.id)
          ) {
            participants.push(team.id);
            participantIds.add(team.id);
          }
        });
      qualifiedTeamIds[target.id] = participants;
    });
  });

  return qualifiedTeamIds;
}
