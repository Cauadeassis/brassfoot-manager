import { Match, MatchEvent, MatchTeams } from "../../types/match";
import { Player } from "../../types/player";
import { GameState } from "../../types/state";
import MatchEngine from "./MatchEngine";

export interface CPUMatchResult {
  matchId: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
}

export interface SimulateCPUMatchesProps extends Pick<
  GameState,
  "teams" | "players"
> {
  pendingMatches: Match[];
}

interface SimulateBackgroundMatchProps extends MatchTeams {
  match: Match;
  playersMap: Record<string, Player>;
}

function simulateBackgroundMatch({
  match,
  homeTeam,
  awayTeam,
  playersMap,
}: SimulateBackgroundMatchProps): CPUMatchResult {
  const engine = new MatchEngine(
    homeTeam,
    awayTeam,
    playersMap,
    undefined,
    match.id,
  );
  const summary = engine.simulateBackground();
  return {
    matchId: match.id,
    homeGoals: summary.homeGoals,
    awayGoals: summary.awayGoals,
    events: summary.events,
  };
}

export function simulateCPUMatches({
  pendingMatches,
  teams,
  players,
}: SimulateCPUMatchesProps): CPUMatchResult[] {
  const results: CPUMatchResult[] = [];
  for (const match of pendingMatches) {
    if (match.simulated) continue;
    const homeTeam = teams[match.homeTeamId];
    const awayTeam = teams[match.awayTeamId];
    if (!homeTeam || !awayTeam) continue;

    results.push(
      simulateBackgroundMatch({
        match,
        homeTeam,
        awayTeam,
        playersMap: players,
      }),
    );
  }
  return results;
}
