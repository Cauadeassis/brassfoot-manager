import { CompetitionId } from "../../../types/competition";
import {
  Player,
  PlayerStatistic,
  PlayerStatistics,
} from "../../../types/player";
import { HistoryKey } from "../../../types/team";
import { Team } from "../../../types/team";
import { MatchEvent } from "../../../types/match";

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

function initPlayerHistory({
  player,
  historyKey,
  season,
  competitionId,
  teamId,
}: InitialPlayerHistoryProps): void {
  if (player.history[historyKey]) return;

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

export function updatePlayersAppearances({
  homeTeam,
  awayTeam,
  events,
  players,
  historyKey,
  season,
  competitionId,
}: {
  homeTeam: Team;
  awayTeam: Team;
  events: MatchEvent[];
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
}): void {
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
      if (!player) return;

      initPlayerHistory({
        player,
        historyKey,
        season,
        competitionId,
        teamId: team.id,
      });
      const statistics = player.history[historyKey];
      if (!statistics) {
        throw new Error(`Could not initialize history for player ${playerId}.`);
      }
      statistics.matchesPlayed += 1;
    });
  });
}

const incrementStatistic: Record<
  PlayerStatistic,
  (statistics: PlayerStatistics) => void
> = {
  goals: (statistics) => {
    if (statistics.role !== "attacker") {
      throw new Error("Goalkeeper history cannot record an attacker goal.");
    }
    statistics.goals += 1;
  },
  assists: (statistics) => {
    if (statistics.role !== "attacker") {
      throw new Error("Goalkeeper history cannot record an attacker assist.");
    }
    statistics.assists += 1;
  },
  defenses: (statistics) => {
    if (statistics.role !== "goalkeeper") {
      throw new Error("Attacker history cannot record a goalkeeper defense.");
    }
    statistics.defenses += 1;
  },
  redCards: (statistics) => {
    statistics.redCards += 1;
  },
  yellowCards: (statistics) => {
    statistics.yellowCards += 1;
  },
  matchesPlayed: (statistics) => {
    statistics.matchesPlayed += 1;
  },
};

function findPlayerTeam(playerId: string, teams: Team[]): Team {
  const team = teams.find((candidate) =>
    candidate.squad.playerIds.includes(playerId),
  );
  if (!team) {
    throw new Error(`Could not find a match squad for player ${playerId}.`);
  }
  return team;
}

export function applyPlayerStatistic({
  playerId,
  statistic,
  players,
  historyKey,
  season,
  competitionId,
  teams,
}: {
  playerId: string;
  statistic: PlayerStatistic;
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
  teams: Team[];
}): void {
  const player = players[playerId];
  if (!player) throw new Error(`Invalid player Id: ${playerId}`);

  let statistics = player.history[historyKey];
  if (!statistics) {
    const team = findPlayerTeam(playerId, teams);
    initPlayerHistory({
      player,
      historyKey,
      season,
      competitionId,
      teamId: team.id,
    });
    statistics = player.history[historyKey];
    if (!statistics) {
      throw new Error(`Could not initialize history for player ${playerId}.`);
    }
    statistics.matchesPlayed += 1;
  }

  incrementStatistic[statistic](statistics);
}
