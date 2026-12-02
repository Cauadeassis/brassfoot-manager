import COMPETITIONS from "../data/competitions";
import { CompetitionId, CompetitionState } from "../types/competition";
import { GameState } from "../types/state";
import { Player, PlayerTournamentStatistics } from "../types/player";
import { HistoryKey, Team } from "../types/team";
import generateSeason from "./generators/season";
import { getStandings } from "./managers/standings";

type CompletedMatch = CompetitionState["matches"][number][number];

export function isSeasonComplete(state: GameState): boolean {
  const matches = state.calendar.flatMap((day) => day.matches);

  return matches.length > 0 && matches.every((match) => match.simulated);
}

function getCompetitionMatches(
  competition: CompetitionState,
): CompletedMatch[] {
  return competition.matches.flatMap((round) => round);
}

function getOrderedStandings(competition: CompetitionState) {
  return [...competition.standings].sort((first, second) => {
    if (second.points !== first.points) return second.points - first.points;
    const firstGoalDifference = first.goalsFor - first.goalsAgainst;
    const secondGoalDifference = second.goalsFor - second.goalsAgainst;
    if (secondGoalDifference !== firstGoalDifference) {
      return secondGoalDifference - firstGoalDifference;
    }
    if (second.goalsFor !== first.goalsFor) {
      return second.goalsFor - first.goalsFor;
    }
    return second.wins - first.wins;
  });
}

function addTrophy(
  owner: { trophies: Team["trophies"] },
  competitionId: CompetitionId,
  season: number,
): void {
  owner.trophies ??= {};
  const years = owner.trophies[competitionId] ?? [];
  if (!years.includes(season)) {
    owner.trophies[competitionId] = [...years, season];
  }
}

function getCupChampion(matches: CompletedMatch[]): string | undefined {
  if (matches.length === 0 || matches.some((match) => !match.simulated)) {
    return undefined;
  }

  const finalRound = Math.max(...matches.map((match) => match.round));
  const finalMatches = matches.filter((match) => match.round === finalRound);
  if (finalMatches.length !== 1) return undefined;

  const finalMatch = finalMatches[0];
  const firstLeg = matches.find(
    (match) =>
      match.round === finalRound - 1 &&
      match.homeTeamId === finalMatch.awayTeamId &&
      match.awayTeamId === finalMatch.homeTeamId,
  );
  if (!firstLeg) {
    return finalMatch.goals.home >= finalMatch.goals.away
      ? finalMatch.homeTeamId
      : finalMatch.awayTeamId;
  }

  const aggregateHomeGoals = firstLeg.goals.away + finalMatch.goals.home;
  const aggregateAwayGoals = firstLeg.goals.home + finalMatch.goals.away;
  return aggregateHomeGoals >= aggregateAwayGoals
    ? firstLeg.awayTeamId
    : firstLeg.homeTeamId;
}

function getCompetitionChampion({
  competition,
}: {
  competition: CompetitionState;
}): string | undefined {
  const definition = COMPETITIONS.find(({ id }) => id === competition.id);
  if (!definition) return undefined;

  if (definition.rules.format === "cup") {
    return getCupChampion(getCompetitionMatches(competition));
  }

  return getOrderedStandings(competition)[0]?.teamId;
}

function getCompetitionPlayerStatistics({
  competition,
  players,
  season,
}: {
  competition: CompetitionState;
  players: Record<string, Player>;
  season: number;
}): PlayerTournamentStatistics[] {
  const historyKey = `${season}_${competition.id}` as HistoryKey;

  return Object.values(players).flatMap((player) => {
    const statistics = player.history?.[historyKey];
    if (!statistics || statistics.matchesPlayed <= 0) return [];

    return [
      {
        playerId: player.id,
        teamId: statistics.teamId,
        goals: statistics.role === "attacker" ? statistics.goals : 0,
        assists: statistics.role === "attacker" ? statistics.assists : 0,
      },
    ];
  });
}

function snapshotCompetition(competition: CompetitionState): CompetitionState {
  return {
    ...competition,
    matches: competition.matches.map((round) =>
      round.map((match) => ({ ...match, goals: { ...match.goals } })),
    ),
    standings: competition.standings.map((standing) => ({ ...standing })),
    stats: competition.stats.map((statistic) => ({ ...statistic })),
  };
}

function finalizeCompetitions(state: GameState, season: number): void {
  const calendarMatches = state.calendar.flatMap((day) => day.matches);

  state.competitions.forEach((competition) => {
    const completedMatches = calendarMatches.filter(
      (match) => match.competitionId === competition.id,
    );
    const rounds = [...new Set(completedMatches.map((match) => match.round))]
      .sort((first, second) => first - second)
      .map((round) =>
        completedMatches.filter((match) => match.round === round),
      );
    competition.matches = rounds;
    competition.stats = getCompetitionPlayerStatistics({
      competition,
      players: state.players,
      season,
    });

    if (
      completedMatches.length === 0 ||
      completedMatches.some((match) => !match.simulated)
    ) {
      return;
    }

    const championId = getCompetitionChampion({ competition });
    const champion = championId ? state.teams[championId] : undefined;
    if (!champion) return;

    addTrophy(champion, competition.id, season);
    const historyKey = `${season}_${competition.id}` as HistoryKey;
    Object.values(state.players).forEach((player) => {
      const playerCompetitionStats = player.history?.[historyKey];
      if (
        playerCompetitionStats?.teamId === champion.id &&
        playerCompetitionStats.matchesPlayed > 0
      ) {
        addTrophy(player, competition.id, season);
      }
    });
  });

  state.competitionHistory ??= {};
  state.competitionHistory[season] =
    state.competitions.map(snapshotCompetition);
}

function applyLeagueMovement({
  state,
  season,
}: {
  state: GameState;
  season: number;
}): void {
  const teamValues = Object.values(state.teams);
  const competitions = new Map(
    COMPETITIONS.map((competition) => [competition.id, competition]),
  );
  const activeCompetitionIds = new Set(
    state.competitions.map((competition) => competition.id),
  );
  const nationalities = new Set(
    teamValues
      .filter((team) => team.type === "club")
      .map((team) => team.nationality),
  );

  nationalities.forEach((nationality) => {
    const divisionAId = `${nationality}_league_A` as CompetitionId;
    const divisionBId = `${nationality}_league_B` as CompetitionId;
    const divisionACompetition = competitions.get(divisionAId);
    const divisionBCompetition = competitions.get(divisionBId);
    if (
      !divisionACompetition ||
      !divisionBCompetition ||
      !activeCompetitionIds.has(divisionAId) ||
      !activeCompetitionIds.has(divisionBId)
    ) {
      return;
    }

    const relegation = divisionACompetition.output?.find(
      (target) => target.id === divisionBId && target.isRelegation,
    );
    const promotion = divisionBCompetition.output?.find(
      (target) => target.id === divisionAId && !target.isRelegation,
    );
    if (!relegation || !promotion) return;

    const divisionA = getStandings({
      teams: teamValues,
      competitionId: divisionAId,
      season,
    });
    const divisionB = getStandings({
      teams: teamValues,
      competitionId: divisionBId,
      season,
    });

    if (relegation.slots > 0) {
      divisionA.slice(-relegation.slots).forEach((team) => {
        team.division = "B";
      });
    }
    if (promotion.slots > 0) {
      divisionB.slice(0, promotion.slots).forEach((team) => {
        team.division = "A";
      });
    }
  });
}

export function advanceSeason(state: GameState): boolean {
  const nextYear = Math.max(
    Number(state.currentDate.slice(0, 4)),
    state.season + 1,
  );
  if (!isSeasonComplete(state)) return false;

  const completedSeason = state.season;
  finalizeCompetitions(state, completedSeason);
  applyLeagueMovement({ state, season: completedSeason });

  const newSeason = generateSeason({
    teams: Object.values(state.teams),
    season: nextYear,
  });

  state.season = nextYear;
  state.currentDate = `${nextYear}-01-01`;
  state.calendar = newSeason.calendar;
  state.competitions = newSeason.competitions;
  state.results = [];
  state.status = "IDLE";
  return true;
}
