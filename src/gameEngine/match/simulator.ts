import { GoalkeeperSkills, AttackerSkills } from "../../types/player";
import { Player } from "../../types/player";
import {
  MatchTeams,
  MatchTeamsNumbers,
  ShotResultMap,
} from "../../types/match";
import { getGoalkeeper, getStarters } from "../team";

export interface SimulateShotProps {
  shooterShootingAttribute: number;
  goalkeeperReflexesAttribute: number;
  isPenaltyKick?: boolean;
}

export interface SimulateCornerProps {
  cornerTaker: Player;
  headerPlayer: Player;
  goalkeeper: Player;
}

export interface SimulateFreeKickProps {
  freeKickTaker: Player;
  goalkeeper: Player;
  distanceFromGoal: number;
}

export interface SimulateSetPieceShotProps {
  shooter: Player;
  goalkeeper: Player;
  setPiece: "penalty" | "free_kick";
  distanceFromGoal: number;
}

export type SetPieceShotOutcome = "missed" | "blocked" | "saved" | "goal";

export function simulateSetPieceShot({
  shooter,
  goalkeeper,
  setPiece,
  distanceFromGoal,
}: SimulateSetPieceShotProps): SetPieceShotOutcome {
  const goalkeeperSkills = goalkeeper.currentSkills as GoalkeeperSkills;
  const shooting = shooter.currentSkills.shooting;
  const reflexes = goalkeeperSkills.reflexes;

  if (setPiece === "penalty") {
    if (Math.random() >= 0.9) return "missed";
    const goalChance = Math.min(
      0.9,
      Math.max(0.1, (75 + shooting - reflexes) / 100),
    );
    return Math.random() < goalChance ? "goal" : "saved";
  }

  const skills = shooter.currentSkills as AttackerSkills;
  const accuracy = Math.min(
    0.9,
    Math.max(
      0.1,
      (skills.shooting * 0.75 + skills.vision * 0.25) / 100 -
        (distanceFromGoal - 20) * 0.015,
    ),
  );
  if (Math.random() >= accuracy) return "missed";
  if (Math.random() < 0.2) return "blocked";

  const goalChance = Math.min(
    0.9,
    Math.max(0.1, (50 + shooting - reflexes) / 100),
  );
  return Math.random() < goalChance ? "goal" : "saved";
}

export function simulatePenaltyShootout({
  homeTeam,
  awayTeam,
  playersMap,
}: MatchTeams & { playersMap: Record<string, Player> }): MatchTeamsNumbers {
  const homeShooters = getStarters({ team: homeTeam, playersMap }).filter(
    (player) => !player.injury && player.position !== "GK",
  );
  const awayShooters = getStarters({ team: awayTeam, playersMap }).filter(
    (player) => !player.injury && player.position !== "GK",
  );
  if (homeShooters.length === 0 || awayShooters.length === 0) {
    throw new Error(
      "A penalty shootout requires an available shooter per team.",
    );
  }

  const homeGoalkeeper = getGoalkeeper({ team: homeTeam, playersMap });
  const awayGoalkeeper = getGoalkeeper({ team: awayTeam, playersMap });
  const score = { home: 0, away: 0 };

  const takePenalty = (side: "home" | "away", attempt: number): void => {
    const shooters = side === "home" ? homeShooters : awayShooters;
    const goalkeeper = side === "home" ? awayGoalkeeper : homeGoalkeeper;
    const shooter = shooters[attempt % shooters.length];
    if (
      simulateSetPieceShot({
        shooter,
        goalkeeper,
        setPiece: "penalty",
        distanceFromGoal: 11,
      }) === "goal"
    ) {
      score[side] += 1;
    }
  };

  for (let attempt = 0; attempt < 5; attempt += 1) {
    takePenalty("home", attempt);
    takePenalty("away", attempt);

    const remainingAttempts = 4 - attempt;
    if (score.home > score.away + remainingAttempts) return score;
    if (score.away > score.home + remainingAttempts) return score;
  }

  for (let attempt = 0; score.home === score.away; attempt += 1) {
    takePenalty("home", attempt + 5);
    takePenalty("away", attempt + 5);
  }

  return score;
}

export function simulateShot({
  shooterShootingAttribute,
  goalkeeperReflexesAttribute,
  isPenaltyKick = false,
}: SimulateShotProps): ShotResultMap["open_play"] {
  const maximumShotOnTargetChance = 0.8;
  const minimumShotOnTargetChance = 0.1;
  const penaltyShotOnTargetChance = 0.9;
  const shotOnTargetChance = isPenaltyKick
    ? penaltyShotOnTargetChance
    : Math.min(
        maximumShotOnTargetChance,
        Math.max(
          minimumShotOnTargetChance,
          (shooterShootingAttribute * 0.5) / 100,
        ),
      );
  const missedShot = Math.random() > shotOnTargetChance;
  if (missedShot) return "missed";
  const basePenaltyGoalChance = 75;
  const baseOpenPlayGoalChance = 50;
  const attributeDifference =
    shooterShootingAttribute - goalkeeperReflexesAttribute;
  const baseChance = isPenaltyKick
    ? basePenaltyGoalChance + attributeDifference
    : baseOpenPlayGoalChance + attributeDifference;
  const finalGoalChance = Math.min(90, Math.max(10, baseChance)) / 100;
  const isGoal = Math.random() < finalGoalChance;
  return isGoal ? "goal" : Math.random() < 0.3 ? "corner" : "defended";
}

export function simulateCorner({
  cornerTaker,
  headerPlayer,
  goalkeeper,
}: SimulateCornerProps): ShotResultMap["corner"] {
  const takerSkills = cornerTaker.currentSkills as AttackerSkills;
  const cornerQualityChance = Math.min(
    0.9,
    Math.max(
      0.1,
      (takerSkills.vision * 0.65 + takerSkills.shooting * 0.35) / 100,
    ),
  );
  const missedCorner = Math.random() > cornerQualityChance;
  if (missedCorner) return "missed";
  const goalkeeperSkills = goalkeeper.currentSkills as GoalkeeperSkills;
  const headerResult = simulateShot({
    shooterShootingAttribute: headerPlayer.currentSkills.shooting,
    goalkeeperReflexesAttribute: goalkeeperSkills.reflexes,
  });
  return headerResult === "corner" ? "defended" : headerResult;
}

export function simulateFreeKick({
  freeKickTaker,
  goalkeeper,
  distanceFromGoal,
}: SimulateFreeKickProps): ShotResultMap["free_kick"] {
  const takerSkills = freeKickTaker.currentSkills as AttackerSkills;
  const skillsWeight =
    (takerSkills.shooting * 0.75 + takerSkills.vision * 0.25) / 100;
  let shotOnTargetChance = skillsWeight - (distanceFromGoal - 20) * 0.015;
  shotOnTargetChance = Math.min(0.9, Math.max(0.1, shotOnTargetChance));
  const missedShot = Math.random() >= shotOnTargetChance;
  if (missedShot) return "missed";
  const blockedByBarrier = Math.random() >= shotOnTargetChance;
  if (blockedByBarrier) return "blocked";
  const goalkeeperSkills = goalkeeper.currentSkills as GoalkeeperSkills;
  const result = simulateShot({
    shooterShootingAttribute: freeKickTaker.currentSkills.shooting,
    goalkeeperReflexesAttribute: goalkeeperSkills.reflexes,
  });
  return result === "corner" ? "defended" : result;
}

interface CalculatePossessionProps {
  homeTeamOverall: number;
  awayTeamOverall: number;
  homePossessionModifier?: number;
  awayPossessionModifier?: number;
}
const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(val, max));
export function calculatePossession({
  homeTeamOverall,
  awayTeamOverall,
  homePossessionModifier = 0,
  awayPossessionModifier = 0,
}: CalculatePossessionProps): MatchTeamsNumbers {
  const overallDiff = homeTeamOverall + 3 - awayTeamOverall;
  const tacticalDiff = homePossessionModifier - awayPossessionModifier;
  const homePossession = 0.5 + overallDiff / 100 + tacticalDiff * 0.5;
  const clampedHome = clamp(homePossession, 0.1, 0.9);
  return {
    home: clampedHome,
    away: 1 - clampedHome,
  };
}

export function calculateTotalShots(
  possession: number,
  tacticalModifier: number,
): number {
  const randomVariance = Math.floor(Math.random() * 5) - 2;
  const calculatedShots =
    Math.round(possession * 10 * (1 + tacticalModifier)) + randomVariance;
  return Math.max(1, calculatedShots);
}
