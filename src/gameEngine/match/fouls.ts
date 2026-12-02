import { Injury, InjurySeverity, Player, Position } from "../../types/player";
import {
  FoulCard,
  FoulIntensity,
  FoulNature,
  FoulSetPiece,
  FoulIncident,
} from "../../types/match";

export type {
  Foul,
  FoulCard,
  FoulIntensity,
  FoulNature,
  FoulSetPiece,
  FoulIncident,
} from "../../types/match";

export interface SimulateFoulProps {
  fouledTeamPlayers: readonly Player[];
  opposingTeamPlayers: readonly Player[];
  setPiece?: FoulSetPiece;
}

export const FOUL_DUEL_POSITIONS: Partial<
  Record<Position, readonly Position[]>
> = {
  PE: ["LE", "LD", "ZA"],
  PD: ["LE", "LD", "ZA"],
  LE: ["PE", "PD"],
  LD: ["PE", "PD"],
  ZA: ["PE", "PD", "CA"],
  CA: ["VOL", "ZA"],
  VOL: ["CA", "ME", "MD", "MA", "MC"],
  ME: ["VOL", "ME", "MD", "MA", "MC"],
  MD: ["VOL", "ME", "MD", "MA", "MC"],
  MA: ["VOL", "ME", "MD", "MA", "MC"],
  MC: ["VOL", "ME", "MD", "MA", "MC"],
};

export const FOUL_INTENSITY_RISK_FACTORS: Record<FoulIntensity, number> = {
  light: 0.25,
  moderate: 0.6,
  hard: 1,
};

const FOUL_NATURES: readonly FoulNature[] = [
  "accidental",
  "intentional",
  "malicious",
];
const FOUL_INTENSITIES: readonly FoulIntensity[] = [
  "light",
  "moderate",
  "hard",
];
const MIN_DISTANCE_FROM_GOAL = 5;
const MAX_DISTANCE_FROM_GOAL = 40;

const randomIndex = (length: number): number =>
  Math.floor(Math.random() * length);

function calculateFoulIntensity(player: Player): FoulIntensity {
  const physical = player.currentSkills.physical;
  const fatigue = 100 - player.stamina;
  const impactScore = physical * 0.6 + fatigue * 0.4;
  const score = Math.max(
    0,
    Math.min(100, impactScore + Math.random() * 30 - 15),
  );
  if (score < 40) return "light";
  if (score < 75) return "moderate";
  return "hard";
}

function determineCard(nature: FoulNature): FoulCard {
  const roll = Math.random();
  if (nature === "accidental") return roll < 0.2 ? "yellow" : null;
  if (nature === "intentional") {
    if (roll < 0.1) return "red";
    return roll < 0.85 ? "yellow" : null;
  }
  return roll < 0.5 ? "red" : "yellow";
}

function calculateInjuryProbability(
  intensity: FoulIntensity,
  victim: Player,
): number {
  const physical = Math.max(0, Math.min(100, victim.currentSkills.physical));
  const stamina = Math.max(0, Math.min(100, victim.stamina));
  const physicalProtection = Math.exp(-0.035 * (physical - 60));
  const fatigueFactor = Math.exp(-0.035 * (stamina - 60));
  return Math.min(
    0.95,
    0.3 *
      FOUL_INTENSITY_RISK_FACTORS[intensity] *
      physicalProtection *
      fatigueFactor,
  );
}

function createInjury(severity: InjurySeverity): Injury {
  const remainingWeeks =
    severity === "short"
      ? 1
      : severity === "medium"
        ? 2 + randomIndex(3)
        : 5 + randomIndex(8);
  const temporaryPhysicalPenalty =
    severity === "short" ? 2 : severity === "medium" ? 5 : 10;

  return {
    severity,
    remainingWeeks,
    temporaryPhysicalPenalty,
    permanentPhysicalPenalty: severity === "high" ? randomIndex(3) : 0,
  };
}

function checkPlayerInjury(
  intensity: FoulIntensity,
  victim: Player,
): Injury | null {
  if (
    victim.injury ||
    Math.random() >= calculateInjuryProbability(intensity, victim)
  ) {
    return null;
  }

  const severityRoll = Math.random();
  const severity: InjurySeverity =
    intensity === "light"
      ? severityRoll < 0.9
        ? "short"
        : "medium"
      : intensity === "moderate"
        ? severityRoll < 0.6
          ? "short"
          : "medium"
        : severityRoll < 0.3
          ? "short"
          : severityRoll < 0.75
            ? "medium"
            : "high";

  return createInjury(severity);
}

export function simulateFoul({
  fouledTeamPlayers,
  opposingTeamPlayers,
  setPiece: requestedSetPiece,
}: SimulateFoulProps): FoulIncident | null {
  if (fouledTeamPlayers.length === 0 || opposingTeamPlayers.length === 0) {
    return null;
  }

  const opposingPositions = new Set(
    opposingTeamPlayers.map((player) => player.position),
  );
  const eligibleFouledPlayers = fouledTeamPlayers.filter((player) =>
    FOUL_DUEL_POSITIONS[player.position]?.some((position) =>
      opposingPositions.has(position),
    ),
  );
  if (eligibleFouledPlayers.length === 0) return null;

  const playerSuffered =
    eligibleFouledPlayers[randomIndex(eligibleFouledPlayers.length)];
  const duelPositions = FOUL_DUEL_POSITIONS[playerSuffered.position];
  if (!duelPositions) return null;
  const eligiblePositions = duelPositions.filter((position) =>
    opposingPositions.has(position),
  );
  const committedPosition =
    eligiblePositions[randomIndex(eligiblePositions.length)];
  const playersAtPosition = opposingTeamPlayers.filter(
    (player) => player.position === committedPosition,
  );
  const playerCommitted =
    playersAtPosition[randomIndex(playersAtPosition.length)];
  const distanceFromGoal =
    requestedSetPiece === undefined
      ? MIN_DISTANCE_FROM_GOAL +
        Math.random() * (MAX_DISTANCE_FROM_GOAL - MIN_DISTANCE_FROM_GOAL)
      : (requestedSetPiece === "penalty" ? MIN_DISTANCE_FROM_GOAL : 16) +
        Math.random() *
          (MAX_DISTANCE_FROM_GOAL -
            (requestedSetPiece === "penalty" ? MIN_DISTANCE_FROM_GOAL : 16));
  const setPiece =
    requestedSetPiece ?? (distanceFromGoal < 16 ? "penalty" : "free_kick");
  const nature = FOUL_NATURES[randomIndex(FOUL_NATURES.length)];
  const intensity = calculateFoulIntensity(playerCommitted);

  return {
    playerSuffered,
    playerCommitted,
    distanceFromGoal,
    setPiece,
    nature,
    intensity,
    card: determineCard(nature),
    injury: checkPlayerInjury(intensity, playerSuffered),
  };
}
