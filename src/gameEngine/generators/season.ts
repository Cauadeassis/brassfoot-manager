import COMPETITIONS from "../../data/competitions";
import { Team } from "../../types/team";
import { GameState } from "../../types/state";
import {
  CompetitionId,
  CompetitionState,
  Frequency,
} from "../../types/competition";
import { generateMatches } from "./matches";
import { buildMasterCalendar } from "./calendar";
import { CompetitionSlot } from "./calendar";
import { Match } from "../../types/match";
import { SeasonGenerationError } from "../../errors";
import { isEligible } from "./eligibility";

export { isEligible } from "./eligibility";

interface GenerateSeasonProps {
  teams: Team[];
  season: number;
  qualifiedTeamIds?: Partial<Record<CompetitionId, string[]>>;
  teamPlayerIdsByTeam?: Record<string, string[]>;
}

interface GenerateSeasonResult {
  calendar: GameState["calendar"];
  competitions: CompetitionState[];
}

const FREQUENCY_INTERVALS: Record<Frequency, number> = {
  anual: 1,
  bienal: 2,
  quadrienal: 4,
};

const COMPETITION_CYCLE_START_YEAR = 2026;

function isCompetitionScheduled(
  frequency: Frequency | undefined,
  year: number,
) {
  const interval = FREQUENCY_INTERVALS[frequency ?? "anual"];
  return (year - COMPETITION_CYCLE_START_YEAR) % interval === 0;
}

const generateSeason = ({
  teams,
  season,
  qualifiedTeamIds = {},
  teamPlayerIdsByTeam,
}: GenerateSeasonProps): GenerateSeasonResult => {
  if (!teams || teams.length === 0) {
    throw SeasonGenerationError.missingTeams();
  }
  const scheduledPlayerIdsByTeam =
    teamPlayerIdsByTeam ??
    Object.fromEntries(
      teams.map((team) => [team.id, team.squad?.starterIds ?? []]),
    );
  const competitionsSlots: CompetitionSlot[] = [];
  const initialCompetitionsState: CompetitionState[] = [];
  COMPETITIONS.forEach((competition) => {
    if (!isCompetitionScheduled(competition.frequency, season)) return;
    const qualifiedIds = qualifiedTeamIds[competition.id];
    if (competition.input && !qualifiedIds) return;
    const qualifiedIdSet = new Set(qualifiedIds ?? []);
    const eligibleTeams = teams.filter(
      (team) =>
        (!competition.input || qualifiedIdSet.has(team.id)) &&
        isEligible({ team, eligibility: competition.eligibility }),
    );
    if (eligibleTeams.length === 0) return;
    let matches: Match[][] = [];
    try {
      matches = generateMatches({
        teams: eligibleTeams,
        rules: competition.rules,
        competitionId: competition.id,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      throw SeasonGenerationError.competitionGenerationFailed({
        competitionId: competition.id,
        details: errorMessage,
      });
    }

    const groupByTeamId = new Map<string, string>();
    matches.flat().forEach((match) => {
      if (!match.groupId) return;
      groupByTeamId.set(match.homeTeamId, match.groupId);
      groupByTeamId.set(match.awayTeamId, match.groupId);
    });

    competitionsSlots.push({
      competitionId: competition.id,
      matches,
      format: competition.rules.format,
    });
    initialCompetitionsState.push({
      id: competition.id,
      standings: eligibleTeams.map((team) => ({
        teamId: team.id,
        ...(groupByTeamId.has(team.id)
          ? { groupId: groupByTeamId.get(team.id) }
          : {}),
        points: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        matchesPlayed: 0,
      })),
      matches,
      stats: [],
    });
  });
  const calendar = buildMasterCalendar({
    season,
    competitions: competitionsSlots,
    teamPlayerIdsByTeam: scheduledPlayerIdsByTeam,
  });

  return { calendar, competitions: initialCompetitionsState };
};

export default generateSeason;
