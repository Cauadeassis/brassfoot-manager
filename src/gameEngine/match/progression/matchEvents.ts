import { CompetitionId } from "../../../types/competition";
import { MatchEvent } from "../../../types/match";
import { Player } from "../../../types/player";
import { HistoryKey } from "../../../types/team";
import { Team } from "../../../types/team";
import { applyPlayerInjury } from "../../player";
import { getPlayerEventEffects } from "../events/effects";
import { applyPlayerStatistic } from "./playerStatistics";

export function processMatchEvents({
  events,
  players,
  historyKey,
  season,
  competitionId,
  homeTeam,
  awayTeam,
}: {
  events: MatchEvent[];
  players: Record<string, Player>;
  historyKey: HistoryKey;
  season: number;
  competitionId: CompetitionId;
  homeTeam: Team;
  awayTeam: Team;
}): void {
  events.forEach((matchEvent) => {
    getPlayerEventEffects(matchEvent).forEach((effect) => {
      if (effect.type === "statistic") {
        applyPlayerStatistic({
          playerId: effect.playerId,
          statistic: effect.statistic,
          players,
          historyKey,
          season,
          competitionId,
          teams: [homeTeam, awayTeam],
        });
        return;
      }

      const injuredPlayer = players[effect.playerId];
      if (!injuredPlayer) {
        throw new Error(`Invalid player Id for injury: ${effect.playerId}`);
      }
      if (injuredPlayer.injury) return;

      players[injuredPlayer.id] = applyPlayerInjury({
        player: injuredPlayer,
        injury: effect.injury,
      });
    });
  });
}
