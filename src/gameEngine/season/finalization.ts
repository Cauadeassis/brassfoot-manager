import COMPETITIONS from "../../data/competitions";
import { CompetitionId, CompetitionState } from "../../types/competition";
import { Player, PlayerTournamentStatistics } from "../../types/player";
import { GameState } from "../../types/state";
import { HistoryKey, Team } from "../../types/team";

type CompletedMatch = CompetitionState["matches"][number][number];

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
  const taggedFinals = matches.filter((match) => match.isFinal);
  const finalMatches =
    taggedFinals.length > 0
      ? taggedFinals
      : matches.filter((match) => match.round === finalRound);
  if (finalMatches.length !== 1) return undefined;

  const finalMatch = finalMatches[0];
  const firstLeg = matches.find(
    (match) =>
      match.round === finalRound - 1 &&
      match.homeTeamId === finalMatch.awayTeamId &&
      match.awayTeamId === finalMatch.homeTeamId,
  );
  if (!firstLeg) {
    if (finalMatch.goals.home !== finalMatch.goals.away) {
      return finalMatch.goals.home > finalMatch.goals.away
        ? finalMatch.homeTeamId
        : finalMatch.awayTeamId;
    }
  }

  if (firstLeg) {
    const aggregateHomeGoals = firstLeg.goals.away + finalMatch.goals.home;
    const aggregateAwayGoals = firstLeg.goals.home + finalMatch.goals.away;
    if (aggregateHomeGoals !== aggregateAwayGoals) {
      return aggregateHomeGoals > aggregateAwayGoals
        ? firstLeg.awayTeamId
        : firstLeg.homeTeamId;
    }
  }

  const penaltyShootout = finalMatch.penaltyShootout;
  if (!penaltyShootout || penaltyShootout.home === penaltyShootout.away) {
    return undefined;
  }
  return penaltyShootout.home > penaltyShootout.away
    ? finalMatch.homeTeamId
    : finalMatch.awayTeamId;
}

function getCompetitionChampion({
  competition,
}: {
  competition: CompetitionState;
}): string | undefined {
  const definition = COMPETITIONS.find(({ id }) => id === competition.id);
  if (!definition) return undefined;

  if (
    definition.rules.format === "cup" ||
    (definition.rules.format === "mixed" && definition.rules.knockoutTeams)
  ) {
    const matches = getCompetitionMatches(competition).filter(
      (match) =>
        definition.rules.format !== "mixed" || match.stage === "knockout",
    );
    return getCupChampion(matches);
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
      round.map((match) => ({
        ...match,
        goals: { ...match.goals },
        ...(match.penaltyShootout
          ? { penaltyShootout: { ...match.penaltyShootout } }
          : {}),
      })),
    ),
    standings: competition.standings.map((standing) => ({ ...standing })),
    stats: competition.stats.map((statistic) => ({ ...statistic })),
  };
}

export function finalizeCompetitions(state: GameState, season: number): void {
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
