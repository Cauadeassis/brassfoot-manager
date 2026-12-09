import type { GameState } from "../types/state";
import type { Player } from "../types/player";
import type { Team } from "../types/team";
import { isContractActive } from "./contracts";

export function getMonthlyPayroll({
  team,
  players,
  currentDate,
}: {
  team: Team;
  players: Record<string, Player>;
  currentDate: string;
}): number {
  if (team.type !== "club") return 0;
  return Object.values(players).reduce((total, player) => {
    if (
      !player?.contract ||
      player.currentTeamId !== team.id ||
      !isContractActive(player.contract, currentDate)
    ) {
      return total;
    }
    return total + player.contract.salary;
  }, 0);
}

type PayrollState = Pick<
  GameState,
  "currentDate" | "players" | "teams" | "payrollSalaryDays"
>;

export function accrueDailyPayroll(state: PayrollState, date: string): void {
  state.payrollSalaryDays ??= {};
  Object.values(state.players).forEach((player) => {
    const teamId = player.currentTeamId;
    if (
      !teamId ||
      !state.teams[teamId] ||
      !player.contract ||
      !isContractActive(player.contract, date)
    ) {
      return;
    }

    state.payrollSalaryDays[teamId] =
      (state.payrollSalaryDays[teamId] ?? 0) + player.contract.salary;
  });
}

export function settleMonthlyPayroll(state: PayrollState): void {
  state.payrollSalaryDays ??= {};
  const [year, month, day] = state.currentDate.split("-").map(Number);
  if (day !== 1) return;

  const daysInPreviousMonth = new Date(year, month - 1, 0).getDate();
  Object.entries(state.payrollSalaryDays).forEach(([teamId, salaryDays]) => {
    const team = state.teams[teamId];
    if (team) team.money -= Math.round(salaryDays / daysInPreviousMonth);
  });

  state.payrollSalaryDays = {};
}
