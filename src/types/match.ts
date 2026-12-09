import { CompetitionId } from "./competition";
import { Injury, Player } from "./player";
import { Team } from "./team";

export interface MatchTeamsNumbers {
  home: number;
  away: number;
}
export interface MatchStatistics {
  shots: MatchTeamsNumbers;
  goals: MatchTeamsNumbers;
  possession: MatchTeamsNumbers;
  currentMinute: number;
}

export interface MatchState {
  statistics: MatchStatistics;
  events: MatchEvent[];
}

export type Result = "win" | "draw" | "defeat";

export interface Match {
  id: string;
  competitionId: CompetitionId;
  date: string;
  round: number;
  stage?: "group" | "knockout";
  groupId?: string;
  isFinal?: boolean;
  penaltyShootout?: MatchTeamsNumbers;
  goals: MatchTeamsNumbers;
  homeTeamId: string;
  awayTeamId: string;
  simulated: boolean;
  accelerated: boolean;
}

export type EventType = "shot" | "foul" | "card" | "substitution";
export type MatchSide = "home" | "away";

export type FoulNature = "accidental" | "intentional" | "malicious";
export type FoulIntensity = "light" | "moderate" | "hard";
export type CardColor = "yellow" | "red";
export type FoulCard = CardColor | null;
export type FoulSetPiece = "penalty" | "free_kick";
export type SetPieceOutcome = "missed" | "blocked" | "saved" | "goal";

interface BaseFoul {
  playerSuffered: Player;
  playerCommitted: Player;
  distanceFromGoal: number;
  nature: FoulNature;
  intensity: FoulIntensity;
  card: FoulCard;
  injury: Injury | null;
}

export interface FoulIncident extends BaseFoul {
  setPiece: FoulSetPiece;
}

export type Foul = FoulIncident &
  (
    | {
        setPiece: "penalty";
        outcome: Exclude<SetPieceOutcome, "blocked">;
        goalkeeper?: Player;
      }
    | {
        setPiece: "free_kick";
        outcome: SetPieceOutcome;
        goalkeeper?: Player;
      }
  );

interface BaseMatchEvent {
  minute: number;
  shield: string;
  side: MatchSide;
}

export type ShotType = "corner" | "open_play" | "free_kick";

export type ShotResultMap = {
  corner: "goal" | "defended" | "missed";
  free_kick: "goal" | "defended" | "missed" | "blocked";
  open_play: "goal" | "defended" | "missed" | "corner";
};

export type Shot = {
  [K in keyof ShotResultMap]: {
    type: K;
    result: ShotResultMap[K];
  };
}[keyof ShotResultMap];

export interface BaseShotLog {
  shooter: Player;
  assistant?: Player;
  goalkeeper?: Player;
}

export interface ShotMatchEvent extends BaseMatchEvent, BaseShotLog {
  type: "shot";
  shot: Shot;
}

export interface CardMatchEvent extends BaseMatchEvent {
  type: "card";
  card: CardColor;
  player: Player;
}

export interface SubstitutionMatchEvent extends BaseMatchEvent {
  type: "substitution";
  playerOut: Player;
  playerIn: Player;
}

export type MatchEvent =
  | ShotMatchEvent
  | (BaseMatchEvent & {
      type: "foul";
      foul: Foul;
    })
  | CardMatchEvent
  | SubstitutionMatchEvent;

export type ShotLog = BaseShotLog &
  (
    | { type: "corner"; result: ShotResultMap["corner"] }
    | { type: "free_kick"; result: ShotResultMap["free_kick"] }
    | { type: "open_play"; result: ShotResultMap["open_play"] }
  );
export interface MatchTeams {
  homeTeam: Team;
  awayTeam: Team;
}
export interface EventLog {
  id: string;
  minute: number;
  shield: string | null;
  icon: string;
  text: EventTextSegment[];
}

export interface EventTextSegment {
  text: string;
  emphasized?: boolean;
}

export type Intensity = "low" | "medium" | "high";
export interface IntensityMessages {
  low: string[];
  medium: string[];
  high: string[];
}
