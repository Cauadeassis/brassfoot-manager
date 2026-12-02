import { PlayerStatistic, PlayerStatistics } from "../../types/player";
import { CalendarDay, GameState } from "../../types/state";
import { HistoryKey, TeamStatistic, TeamStatistics } from "../../types/team";
import { Match, MatchEvent, Result, MatchTeams } from "../../types/match";
import { getPlayerEventEffects } from "./events/effects";
import { Player } from "../../types/player";
import { Team } from "../../types/team";
import { CompetitionId } from "../../types/competition";
import COMPETITIONS from "../../data/competitions";
import { applyPlayerInjury, recoverPlayerFromInjury } from "../player";

export interface MatchResultPayload {
  matchId: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
}

interface GetTeamStatDeltasProps {
  goalsFor: number;
  goalsAgainst: number;
}

interface UpdateTeamsStatisticsProps {
  gameState: GameState;
  competitionId: CompetitionId;
  homeTeam: Team;
  awayTeam: Team;
  homeGoals: number;
  awayGoals: number;
}

interface UpdatePlayerAppearances {
  homeTeam: Team;
  awayTeam: Team;
  events: MatchEvent[];
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
}

interface ApplyPlayerDeltasProps {
  playerId: string;
  statistic: PlayerStatistic;
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
  homeTeam: Team;
  awayTeam: Team;
}

interface ProcessMatchEventsProps {
  events: MatchEvent[];
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
  homeTeam: Team;
  awayTeam: Team;
}

interface ProcessMatchResultsProps {
  gameState: GameState;
  payload: MatchResultPayload;
}

const addDaysToDate = (dateString: string, days: number): string => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const createKnockoutMatch = ({
  competitionId,
  homeTeamId,
  awayTeamId,
  round,
  date,
}: {
  competitionId: CompetitionId;
  homeTeamId: string;
  awayTeamId: string;
  round: number;
  date: string;
}): Match => ({
  id: crypto.randomUUID(),
  competitionId,
  homeTeamId,
  awayTeamId,
  round,
  date,
  simulated: false,
  accelerated: false,
  goals: { home: 0, away: 0 },
});

const addMatchesToCalendar = (
  calendar: GameState["calendar"],
  matches: Match[],
): void => {
  matches.forEach((match) => {
    const calendarDay = calendar.find((day) => day.date === match.date);
    if (calendarDay) {
      calendarDay.matches.push(match);
    } else {
      calendar.push({ date: match.date, matches: [match], events: [] });
    }
  });
  calendar.sort((first, second) => first.date.localeCompare(second.date));
};

const advanceCupIfRoundIsComplete = ({
  gameState,
  currentMatch,
}: {
  gameState: GameState;
  currentMatch: Match;
}): void => {
  const competition = COMPETITIONS.find(
    (candidate) => candidate.id === currentMatch.competitionId,
  );
  if (!competition || competition.rules.format !== "cup") return;

  const gamesPerTie = competition.rules.knockoutGamesPerRound || 1;
  const competitionMatches = gameState.calendar
    .flatMap((day) => day.matches)
    .filter((match) => match.competitionId === currentMatch.competitionId);
  const phaseStartRound =
    Math.floor((currentMatch.round - 1) / gamesPerTie) * gamesPerTie + 1;
  const phaseEndRound = phaseStartRound + gamesPerTie - 1;
  if (currentMatch.round !== phaseEndRound) return;

  const phaseMatches = competitionMatches.filter(
    (match) => match.round >= phaseStartRound && match.round <= phaseEndRound,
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
      return firstLeg.goals.home >= firstLeg.goals.away
        ? firstLeg.homeTeamId
        : firstLeg.awayTeamId;
    }

    const returnLeg = phaseMatches.find(
      (match) =>
        match.round === phaseEndRound &&
        match.homeTeamId === firstLeg.awayTeamId &&
        match.awayTeamId === firstLeg.homeTeamId,
    );
    if (!returnLeg) return firstLeg.homeTeamId;

    const aggregateHomeGoals = firstLeg.goals.home + returnLeg.goals.away;
    const aggregateAwayGoals = firstLeg.goals.away + returnLeg.goals.home;
    return aggregateHomeGoals >= aggregateAwayGoals
      ? firstLeg.homeTeamId
      : firstLeg.awayTeamId;
  });

  if (winners.length < 2) return;
  const lastPhaseDate = phaseMatches.reduce(
    (latest, match) => (match.date > latest ? match.date : latest),
    phaseMatches[0].date,
  );
  const nextMatches: Match[] = [];
  for (let index = 0; index < winners.length; index += 2) {
    const homeTeamId = winners[index];
    const awayTeamId = winners[index + 1];
    if (!awayTeamId) break;
    const firstLegDate = addDaysToDate(lastPhaseDate, 1);
    nextMatches.push(
      createKnockoutMatch({
        competitionId: currentMatch.competitionId,
        homeTeamId,
        awayTeamId,
        round: nextRoundStart,
        date: firstLegDate,
      }),
    );
    if (gamesPerTie === 2) {
      nextMatches.push(
        createKnockoutMatch({
          competitionId: currentMatch.competitionId,
          homeTeamId: awayTeamId,
          awayTeamId: homeTeamId,
          round: nextRoundStart + 1,
          date: addDaysToDate(lastPhaseDate, 2),
        }),
      );
    }
  }

  addMatchesToCalendar(gameState.calendar, nextMatches);
  const competitionState = gameState.competitions.find(
    (state) => state.id === currentMatch.competitionId,
  );
  competitionState?.matches.push(
    ...Array.from({ length: gamesPerTie }, (_, index) =>
      nextMatches.filter((match) => match.round === nextRoundStart + index),
    ),
  );
};

const MATCH_RESULT_MAPPING = {
  win: { wins: 1, points: 3 },
  draw: { draws: 1, points: 1 },
  defeat: { losses: 1 },
} as Record<Result, Partial<TeamStatistics>>;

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
}: GetTeamStatDeltasProps): Partial<TeamStatistics> => {
  const status = getMatchResult({
    scoredGoals: goalsFor,
    concededGoals: goalsAgainst,
  });
  return {
    matchesPlayed: 1,
    goalsFor,
    goalsAgainst,
    ...MATCH_RESULT_MAPPING[status],
  };
};

const initTeamHistory = (team: Team, historyKey: HistoryKey): void => {
  if (!team.history[historyKey as HistoryKey]) {
    team.history[historyKey as HistoryKey] = {
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      matchesPlayed: 0,
    };
  }
};

interface InitialPlayerHistoryProps {
  player: Player;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
  teamId: string;
}

export const emptyBaseStatistics: Pick<
  PlayerStatistics,
  "matchesPlayed" | "yellowCards" | "redCards"
> = {
  matchesPlayed: 0,
  yellowCards: 0,
  redCards: 0,
};

export const progressPlayerInjuries = (
  players: Record<string, Player>,
): void => {
  const dailyRecovery = 1 / 7;

  Object.values(players).forEach((player) => {
    if (!player.injury) return;

    const remainingWeeks = Math.max(
      0,
      player.injury.remainingWeeks - dailyRecovery,
    );
    players[player.id] =
      remainingWeeks < 1e-8
        ? recoverPlayerFromInjury({ player })
        : { ...player, injury: { ...player.injury, remainingWeeks } };
  });
};

const initPlayerHistory = ({
  player,
  historyKey,
  season,
  competitionId,
  teamId,
}: InitialPlayerHistoryProps): void => {
  if (!player.history[historyKey]) {
    player.history[historyKey] =
      player.position === "GK"
        ? {
            role: "goalkeeper",
            season,
            competitionId,
            teamId,
            defenses: 0,
            ...emptyBaseStatistics,
          }
        : {
            role: "attacker",
            season,
            competitionId,
            teamId,
            goals: 0,
            assists: 0,
            ...emptyBaseStatistics,
          };
  }
};

const updateTeamsStatistics = ({
  gameState,
  competitionId,
  homeTeam,
  awayTeam,
  homeGoals,
  awayGoals,
}: UpdateTeamsStatisticsProps): void => {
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
    (c) => c.id === competitionId,
  );

  if (competitionState) {
    const homeStanding = competitionState.standings.find(
      (s) => s.teamId === homeTeam.id,
    );
    const awayStanding = competitionState.standings.find(
      (s) => s.teamId === awayTeam.id,
    );

    if (homeStanding && awayStanding) {
      (Object.entries(homeDeltas) as [keyof TeamStatistics, number][]).forEach(
        ([key, value]) => {
          homeStanding[key] += value;
        },
      );
      (Object.entries(awayDeltas) as [keyof TeamStatistics, number][]).forEach(
        ([key, value]) => {
          awayStanding[key] += value;
        },
      );
    }
  }
  initTeamHistory(homeTeam, historyKey);
  initTeamHistory(awayTeam, historyKey);

  (Object.entries(homeDeltas) as [keyof TeamStatistics, number][]).forEach(
    ([key, value]) => {
      homeTeam.history[historyKey][key] += value;
    },
  );
  (Object.entries(awayDeltas) as [keyof TeamStatistics, number][]).forEach(
    ([key, value]) => {
      awayTeam.history[historyKey][key] += value;
    },
  );
};

const updatePlayersAppearances = ({
  homeTeam,
  awayTeam,
  events,
  players,
  historyKey,
  season,
  competitionId,
}: UpdatePlayerAppearances): void => {
  [
    { team: homeTeam, side: "home" },
    { team: awayTeam, side: "away" },
  ].forEach(({ team, side }) => {
    const participants = new Set(team.squad.starterIds);
    events.forEach((event) => {
      if (event.type === "substitution" && event.side === side) {
        participants.add(event.playerIn.id);
      }
    });

    participants.forEach((playerId) => {
      const player = players[playerId];
      if (player) {
        initPlayerHistory({
          player,
          historyKey,
          season,
          competitionId,
          teamId: team.id,
        });
        player.history[historyKey].matchesPlayed += 1;
      }
    });
  });
};

const applyPlayerDeltas = ({
  playerId,
  statistic,
  players,
  historyKey,
  season,
  competitionId,
  homeTeam,
  awayTeam,
}: ApplyPlayerDeltasProps): void => {
  const targetPlayer = players[playerId];
  if (!targetPlayer) throw new Error(`Invalid player Id: ${playerId}`);
  if (!targetPlayer.history[historyKey]) {
    const playerTeamId =
      (targetPlayer as any).teamId ||
      (JSON.stringify(homeTeam).includes(playerId) ? homeTeam.id : awayTeam.id);
    initPlayerHistory({
      player: targetPlayer,
      historyKey,
      season,
      competitionId,
      teamId: playerTeamId,
    });

    const stats = targetPlayer.history[historyKey] as PlayerStatistics;
    if (stats) {
      stats.matchesPlayed += 1;
    }
  }

  const stats = targetPlayer.history[historyKey];

  if (!stats) throw new Error(`Invalid historyKey for player: ${historyKey}`);

  (stats as any)[statistic] += 1;
};

const processMatchEvents = ({
  events,
  players,
  historyKey,
  season,
  competitionId,
  homeTeam,
  awayTeam,
}: ProcessMatchEventsProps): void => {
  events.forEach((matchEvent) => {
    getPlayerEventEffects(matchEvent).forEach((effect) => {
      try {
        if (effect.type === "statistic") {
          applyPlayerDeltas({
            playerId: effect.playerId,
            statistic: effect.statistic,
            players,
            historyKey,
            season,
            competitionId,
            homeTeam,
            awayTeam,
          });
        } else {
          const injuredPlayer = players[effect.playerId];
          if (injuredPlayer && !injuredPlayer.injury) {
            players[injuredPlayer.id] = applyPlayerInjury({
              player: injuredPlayer,
              injury: effect.injury,
            });
          }
        }
      } catch (error) {
        console.error(error);
      }
    });
  });
};

const updateDayStatus = ({
  gameState,
  calendarDay,
}: {
  gameState: GameState;
  calendarDay: CalendarDay;
}): void => {
  const areAllMatchesSimulated = calendarDay.matches.every(
    (match) => match.simulated,
  );
  if (areAllMatchesSimulated) gameState.status = "IDLE";
};

export const processMatchResults = ({
  gameState,
  payload,
}: ProcessMatchResultsProps): void => {
  const { matchId, homeGoals, awayGoals, events } = payload;
  const calendarDay = gameState.calendar.find((day) =>
    day.matches.some((match) => match.id === matchId),
  );
  if (!calendarDay)
    throw new Error(
      `Couldn't find the day in the calendar for the match ${matchId}...`,
    );
  const currentMatch = calendarDay.matches.find(
    (match) => match.id === matchId,
  );
  if (!currentMatch) throw new Error(`Couldn't find the match: ${matchId}.`);
  if (currentMatch.simulated)
    throw new Error(`Match has already been simulated: ${matchId}.`);
  currentMatch.simulated = true;
  currentMatch.goals.home = homeGoals;
  currentMatch.goals.away = awayGoals;
  gameState.results.push({ ...currentMatch });

  const homeTeam = gameState.teams[currentMatch.homeTeamId];
  const awayTeam = gameState.teams[currentMatch.awayTeamId];

  if (homeTeam && awayTeam) {
    const historyKey =
      `${gameState.season}_${currentMatch.competitionId}` as HistoryKey;
    updateTeamsStatistics({
      gameState,
      competitionId: currentMatch.competitionId,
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

  advanceCupIfRoundIsComplete({ gameState, currentMatch });
  updateDayStatus({ gameState, calendarDay });
};
