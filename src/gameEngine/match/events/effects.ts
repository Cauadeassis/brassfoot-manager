import { MatchEvent, MatchState } from "../../../types/match";
import { Injury } from "../../../types/player";
import { PlayerStatistic } from "../../../types/player";

export type PlayerEventEffect =
  | {
      type: "statistic";
      playerId: string;
      statistic: PlayerStatistic;
    }
  | {
      type: "injury";
      playerId: string;
      injury: Injury;
    };

function incrementShot(event: MatchEvent, state: MatchState): void {
  state.statistics.shots[event.side]++;
}

function incrementGoal(event: MatchEvent, state: MatchState): void {
  state.statistics.goals[event.side]++;
}

export function applyMatchEventEffects(
  event: MatchEvent,
  state: MatchState,
): void {
  if (event.type === "shot") {
    incrementShot(event, state);
    if (event.shot.result === "goal") incrementGoal(event, state);
  } else if (event.type === "foul") {
    incrementShot(event, state);
    if (event.foul.outcome === "goal") incrementGoal(event, state);
  }
}

export function getPlayerEventEffects(event: MatchEvent): PlayerEventEffect[] {
  const effects: PlayerEventEffect[] = [];

  if (event.type === "shot") {
    if (event.shot.result === "goal") {
      effects.push({
        type: "statistic",
        playerId: event.shooter.id,
        statistic: "goals",
      });
      if (event.assistant) {
        effects.push({
          type: "statistic",
          playerId: event.assistant.id,
          statistic: "assists",
        });
      }
    } else if (
      event.goalkeeper &&
      (event.shot.result === "defended" || event.shot.result === "corner")
    ) {
      effects.push({
        type: "statistic",
        playerId: event.goalkeeper.id,
        statistic: "defenses",
      });
    }

    return effects;
  }

  if (event.type === "foul") {
    const { foul } = event;
    if (foul.outcome === "goal") {
      effects.push({
        type: "statistic",
        playerId: foul.playerSuffered.id,
        statistic: "goals",
      });
    } else if (foul.outcome === "saved" && foul.goalkeeper) {
      effects.push({
        type: "statistic",
        playerId: foul.goalkeeper.id,
        statistic: "defenses",
      });
    }

    if (foul.card) {
      effects.push({
        type: "statistic",
        playerId: foul.playerCommitted.id,
        statistic: foul.card === "yellow" ? "yellowCards" : "redCards",
      });
    }
    if (foul.injury) {
      effects.push({
        type: "injury",
        playerId: foul.playerSuffered.id,
        injury: foul.injury,
      });
    }
    return effects;
  }

  if (event.type === "card") {
    effects.push({
      type: "statistic",
      playerId: event.player.id,
      statistic: event.card === "yellow" ? "yellowCards" : "redCards",
    });
  }

  return effects;
}
