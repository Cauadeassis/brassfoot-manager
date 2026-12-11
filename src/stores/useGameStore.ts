import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { simulateCPUMatches } from "../gameEngine/match/orchestrator";
import { createMarketSlice } from "./slices/createMarketSlice";
import { createCalendarSlice } from "./slices/createCalendarSlice";
import { createNationalTeamSlice } from "./slices/createNationalTeamSlice";
import { GameState } from "../types/state";
import { getUpcomingMatches } from "../gameEngine/match/state";
import { toast } from "./useToastStore";
import { advanceSeason as advanceSeasonState } from "../gameEngine/season";
import { processMatchResults } from "../gameEngine/match/progression";
import { MatchEvent } from "../types/match";
import { Team } from "../types/team";
import { getMatchLineupIssue, setStarters } from "../gameEngine/team";
import { MatchSimulationError } from "../errors";
import {
  deleteManualSave as removeManualSave,
  getSave,
  saveAutosave,
  saveManual as writeManualSave,
  overwriteManualSave as replaceManualSave,
} from "./saveRepository";
import { getGameSnapshot } from "./gameSnapshot";
import type {
  GameStore,
  SetModalityProps,
  UpdateTeamMoneyProps,
  ChangeTacticsProps,
  FinishMatchProps,
  LoadStateProps,
} from "./types";

const initialGameState: GameState = {
  careerId: "",
  playTimeSeconds: 0,
  currentDate: "2026-01-01",
  modality: "masculine",
  season: 2026,
  status: "IDLE",
  userTeamId: null,
  teams: {},
  players: {},
  payrollSalaryDays: {},
  competitions: [],
  competitionHistory: {},
  calendar: [],
  notifications: [],
  results: [],
};

function normalizeGameState(savedState: unknown): GameState {
  const legacyState =
    typeof savedState === "object" && savedState !== null
      ? (savedState as Partial<GameState> & { activeMatch?: unknown })
      : {};
  const { activeMatch: _activeMatch, ...gameState } = legacyState;
  const players = Object.fromEntries(
    Object.entries(gameState.players ?? {}).map(([playerId, player]) => [
      playerId,
      {
        ...player,
        market: {
          isTransferListed: player.market?.isTransferListed ?? false,
        },
        contract: player.contract ?? null,
      },
    ]),
  );
  return {
    ...initialGameState,
    ...gameState,
    careerId: gameState.careerId ?? crypto.randomUUID(),
    playTimeSeconds: gameState.playTimeSeconds ?? 0,
    players,
    payrollSalaryDays: gameState.payrollSalaryDays ?? {},
    competitionHistory: gameState.competitionHistory ?? {},
  };
}

const useGameStore = create<GameStore>()(
  immer((...a) => {
    const [set, get] = a;
    return {
      ...initialGameState,
      ...createMarketSlice(...a),
      ...createCalendarSlice(...a),
      ...createNationalTeamSlice(...a),

      loadState: ({ state: savedState }) =>
        set(() => normalizeGameState(savedState)),
      loadSave: async (slotId) => {
        const save = await getSave(slotId);
        if (!save) return false;
        set(() => normalizeGameState(save.gameState));
        return true;
      },
      saveManual: async ({ name }) => {
        return writeManualSave(getGameSnapshot(get()), name);
      },
      overwriteManualSave: async (saveId) => {
        return replaceManualSave(saveId, getGameSnapshot(get()));
      },
      deleteManualSave: async (slotId) => {
        await removeManualSave(slotId);
      },
      tickPlayTime: () =>
        set((state) => {
          state.playTimeSeconds += 1;
        }),
      setModality: ({ modality }) =>
        set((state) => {
          state.modality = modality;
        }),

      updateTeamMoney: ({ teamId, amount }) =>
        set((state) => {
          const team = state.teams[teamId];
          if (team) team.money += amount;
        }),

      resetGame: () => set(() => ({ ...initialGameState })),

      changeTactics: ({ teamId, payload }) => {
        set((state) => {
          const team = state.teams[teamId];
          if (!team) return;
          Object.assign(team.tactics, payload);
          state.teams[teamId] = setStarters({
            team,
            playersMap: state.players,
            modality: state.modality,
          });
        });
      },
      finishMatch: (payload) => {
        const currentState = get();
        const currentDay = currentState.calendar.find(
          (c) => c.date === currentState.currentDate,
        );
        const cpuMatches = currentDay
          ? currentDay.matches.filter(
              (match) =>
                !match.simulated &&
                match.id !== payload.matchId &&
                match.homeTeamId !== currentState.userTeamId &&
                match.awayTeamId !== currentState.userTeamId,
            )
          : [];
        const cpuResults = simulateCPUMatches({
          pendingMatches: cpuMatches,
          teams: currentState.teams,
          players: currentState.players,
        });
        set((state) => {
          const gameState = state as unknown as GameState;
          processMatchResults({ gameState, payload });
          cpuResults.forEach((result) => {
            processMatchResults({
              gameState,
              payload: {
                matchId: result.matchId,
                homeGoals: result.homeGoals,
                awayGoals: result.awayGoals,
                events: result.events,
              },
            });
          });
          state.status = "IDLE";
        });
      },

      startSeason: () => {
        let advanced = false;
        set((state) => {
          advanced = advanceSeasonState(state as unknown as GameState);
        });

        toast({
          messageKey: advanced ? "seasonStarted" : "seasonNotFinished",
          type: advanced ? "ok" : "info",
        });
      },

      getNextMatch: () => {
        const gameState = get();

        if (!gameState.userTeamId) {
          throw MatchSimulationError.missingUserTeam();
        }
        const userTeam = gameState.teams[gameState.userTeamId];
        if (!userTeam) throw MatchSimulationError.missingUserTeam();
        const lineupIssue = getMatchLineupIssue({
          team: userTeam,
          playersMap: gameState.players,
        });
        if (lineupIssue === "insufficientPlayers") {
          throw MatchSimulationError.insufficientPlayers();
        }
        if (lineupIssue === "missingGoalkeeper") {
          throw MatchSimulationError.missingGoalkeeper();
        }

        const nextMatches = getUpcomingMatches({
          calendar: gameState.calendar,
          targetTeamId: gameState.userTeamId,
        });

        if (nextMatches.length === 0) {
          throw MatchSimulationError.noMatchesAvailable();
        }

        const nextMatch = nextMatches[0];

        if (nextMatch.date !== gameState.currentDate) {
          throw MatchSimulationError.dateMismatch(
            nextMatch.date,
            gameState.currentDate,
          );
        }

        return nextMatch;
      },
    };
  }),
);

export default useGameStore;
