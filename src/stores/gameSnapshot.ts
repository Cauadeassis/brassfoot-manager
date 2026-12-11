import { GameState } from "../types/state";
import { GameStore } from "./types";

export function getGameSnapshot(state: GameStore): GameState {
  return {
    careerId: state.careerId,
    playTimeSeconds: state.playTimeSeconds,
    currentDate: state.currentDate,
    modality: state.modality,
    season: state.season,
    status: state.status,
    userTeamId: state.userTeamId,
    players: state.players,
    teams: state.teams,
    payrollSalaryDays: state.payrollSalaryDays,
    competitions: state.competitions,
    competitionHistory: state.competitionHistory,
    calendar: state.calendar,
    notifications: state.notifications,
    results: state.results,
  };
}
