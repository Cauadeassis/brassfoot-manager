import { StateCreator } from "zustand";
import { addPlayer, removePlayer, setStarters } from "../../gameEngine/team";
import { MAX_NATIONAL_TEAM_SQUAD_SIZE } from "../../gameEngine/nationalTeams";
import type { CallUpPlayerResult, GameActions, GameStore } from "../types";

type NationalTeamActions = Pick<
  GameActions,
  "callUpPlayer" | "releaseNationalPlayer"
>;

export const createNationalTeamSlice: StateCreator<
  GameStore,
  [["zustand/immer", never]],
  [],
  NationalTeamActions
> = (set) => ({
  callUpPlayer: (playerId): CallUpPlayerResult => {
    let result: CallUpPlayerResult = "missing-player";
    set((state) => {
      const team = state.userTeamId ? state.teams[state.userTeamId] : undefined;
      const player = state.players[playerId];
      if (!team || team.type !== "national") {
        result = "not-national-team";
        return;
      }
      if (!player) return;
      if (player.nationality !== team.nationality) {
        result = "wrong-nationality";
        return;
      }
      if (team.squad.playerIds.includes(playerId)) {
        result = "already-called-up";
        return;
      }
      if (team.squad.playerIds.length >= MAX_NATIONAL_TEAM_SQUAD_SIZE) {
        result = "squad-full";
        return;
      }

      state.teams[team.id] = setStarters({
        team: addPlayer({ team, playerId }),
        playersMap: state.players,
        modality: state.modality,
      });
      result = "called-up";
    });
    return result;
  },
  releaseNationalPlayer: (playerId) => {
    let released = false;
    set((state) => {
      const team = state.userTeamId ? state.teams[state.userTeamId] : undefined;
      if (
        !team ||
        team.type !== "national" ||
        !team.squad.playerIds.includes(playerId)
      ) {
        return;
      }

      state.teams[team.id] = setStarters({
        team: removePlayer({ team, playerId }),
        playersMap: state.players,
        modality: state.modality,
      });
      released = true;
    });
    return released;
  },
});
