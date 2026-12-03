import NATIONALITIES_DATA from "../../data/nationalities";
import { Competition, CompetitionId } from "../../types/competition";
import { Team } from "../../types/team";
import { getTeamStats } from "../team";
interface GetStandingsProps {
  teams: Team[];
  competitionId: CompetitionId;
  division?: string;
  season: number;
}

export function getStandings({
  teams,
  competitionId,
  division,
  season,
}: GetStandingsProps): Team[] {
  const [prefix, compType, divisionFromId] = competitionId.split("_");
  const effectiveDivision = division ?? divisionFromId;
  const teamsWithStats = teams
    .filter((team) => {
      const { nationality, type } = team;
      const matchesDivision = effectiveDivision
        ? team.division === effectiveDivision
        : true;
      const isNationalLeague =
        nationality === prefix &&
        type === "club" &&
        (!compType || compType === "league");
      const isSameRegion = NATIONALITIES_DATA[nationality]?.region === prefix;
      const expectedTeamType = competitionId.includes("clubs")
        ? "club"
        : "national";
      const isRegionalCompetition = isSameRegion && type === expectedTeamType;
      const matchesLocation = isNationalLeague || isRegionalCompetition;
      return matchesDivision && matchesLocation;
    })
    .map((team) => ({
      team,
      stats: getTeamStats({ team, season, competitionId }),
    }));
  teamsWithStats.sort((itemA, itemB) => {
    const statsA = itemA.stats;
    const statsB = itemB.stats;
    if (statsB.points !== statsA.points) {
      return statsB.points - statsA.points;
    }
    const saldoA = statsA.goalsFor - statsA.goalsAgainst;
    const saldoB = statsB.goalsFor - statsB.goalsAgainst;
    if (saldoB !== saldoA) {
      return saldoB - saldoA;
    }
    if (statsB.goalsFor !== statsA.goalsFor) {
      return statsB.goalsFor - statsA.goalsFor;
    }
    return (statsB.wins ?? 0) - (statsA.wins ?? 0);
  });
  return teamsWithStats.map((item) => item.team);
}
interface GetTeamPositionProps {
  teams: Team[];
  teamId: string;
  competitionId: CompetitionId;
  season: number;
  division?: string;
}

export const getTeamPosition = ({
  teams,
  teamId,
  competitionId,
  season,
  division,
}: GetTeamPositionProps): number => {
  const standings = getStandings({ teams, competitionId, season, division });
  const index = standings.findIndex((team) => team.id === teamId);
  return index !== -1 ? index + 1 : 0;
};

interface ApplyDivisionMovementsProps {
  teams: Team[];
  season: number;
  competitionIds: CompetitionId[];
  competitions: Competition[];
}

export const applyDivisionMovements = ({
  teams,
  season,
  competitionIds,
  competitions,
}: ApplyDivisionMovementsProps): void => {
  const divisionsByTeam = new Map<string, "A" | "B">();

  competitionIds.forEach((competitionId) => {
    const competition = competitions.find((item) => item.id === competitionId);
    if (!competition) return;

    const standings = getStandings({
      teams,
      competitionId,
      season,
    });

    competition.output?.forEach((target) => {
      const targetDivisionMatch = target.id.match(/_league_([AB])$/);
      if (!targetDivisionMatch) return;

      const targetDivision = targetDivisionMatch[1] as "A" | "B";
      const movingTeams = target.isRelegation
        ? standings.slice(-target.slots)
        : standings.slice(0, target.slots);

      movingTeams.forEach((team) => {
        divisionsByTeam.set(team.id, targetDivision);
      });
    });
  });

  divisionsByTeam.forEach((division, teamId) => {
    const team = teams.find((candidate) => candidate.id === teamId);
    if (team) team.division = division;
  });
};
