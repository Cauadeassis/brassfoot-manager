import {
  GameState,
  SimulationInterrupt,
  TransferProposal,
  TransferProposalResult,
  TransferOffer,
} from "../types/state";
import { Match, MatchEvent } from "../types/match";
import { Modality, Team } from "../types/team";
import { ManualSaveSlot, SaveSlotId } from "./saveRepository";

export interface LoadStateProps {
  state: GameState;
}

export interface SaveManualProps {
  slotId: ManualSaveSlot;
  name?: string;
}

export interface SetModalityProps {
  modality: Modality;
}

export interface UpdateTeamMoneyProps {
  teamId: string;
  amount: number;
}

export interface ChangeTacticsPayload {
  formation?: Team["tactics"]["formation"];
  style?: Team["tactics"]["style"];
  takers?: Team["tactics"]["takers"];
}

export interface ChangeTacticsProps {
  teamId: string;
  payload: ChangeTacticsPayload;
}

export interface FinishMatchProps {
  matchId: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
}

export interface GameActions {
  loadState: (props: LoadStateProps) => void;
  loadSave: (slotId: SaveSlotId) => Promise<boolean>;
  saveManual: (props: SaveManualProps) => Promise<void>;
  deleteManualSave: (slotId: ManualSaveSlot) => Promise<void>;
  setModality: (props: SetModalityProps) => void;
  updateTeamMoney: (props: UpdateTeamMoneyProps) => void;
  resetGame: () => void;
  finishMatch: (props: FinishMatchProps) => void;
  changeTactics: (props: ChangeTacticsProps) => void;
  getNextMatch: () => Match;
  startSeason: () => void;
  callUpPlayer: (playerId: string) => CallUpPlayerResult;
  releaseNationalPlayer: (playerId: string) => boolean;
}

export type CallUpPlayerResult =
  | "called-up"
  | "missing-player"
  | "not-national-team"
  | "wrong-nationality"
  | "already-called-up"
  | "squad-full";

export interface CalendarActions {
  advanceDay: () => void;
  advanceUntilEventOrMatch: () => SimulationInterrupt;
  advanceSeason: () => boolean;
}

export interface MarketActions {
  acceptOffer: (index: number) => void;
  rejectOffer: (index: number) => void;
  toggleTransferListing: (playerId: string) => void;
  makeTransfer: (transfer: TransferOffer) => void;
  generateOffer: () => void;
  aiManageMarket: () => void;
  submitTransferProposal: (
    proposal: TransferProposal,
  ) => TransferProposalResult;
}

export type GameStore = GameState &
  GameActions &
  CalendarActions &
  MarketActions;
