import getPositionsData from "./generators/positions";
import { getRandom } from "../utils";
import {
  Position,
  PlayerSkills,
  Skill,
  Player,
  PlayerStatistics,
  Injury,
} from "../types/player";
import { Team } from "../types/team";
import NATIONALITIES_DATA from "../data/nationalities";
import { Nationality } from "../data/nationalities";
import { Modality } from "../types/team";
import { PlayerGenerationError } from "../errors";
import { CompetitionId } from "../types/competition";
import { createContractFromOffer, generateAIContractOffer } from "./contracts";
import { emptyBaseStatistics } from "./match/progression/playerStatistics";

export interface GeneratePlayerProps {
  position: Position;
  team: Team;
  modality: Modality;
  startDate?: string;
}

interface GetPlayerStatsProps {
  player: Player;
  season?: number;
  competitionId?: CompetitionId | "all";
}

export const getPlayerStats = ({
  player,
  season,
  competitionId,
}: GetPlayerStatsProps): PlayerStatistics => {
  let { matchesPlayed, yellowCards, redCards } = emptyBaseStatistics;
  let goals = 0,
    assists = 0,
    defenses = 0;
  Object.entries(player.history ?? {}).forEach(([historyKey, stats]) => {
    const matchesSeason =
      season === undefined || historyKey.startsWith(`${season}_`);
    const matchesCompetition =
      competitionId === "all" ||
      !competitionId ||
      historyKey.endsWith(`_${competitionId}`);
    if (matchesSeason && matchesCompetition) {
      if (!stats) return;
      matchesPlayed += stats.matchesPlayed || 0;
      yellowCards += stats.yellowCards || 0;
      redCards += stats.redCards || 0;
      if (stats.role === "attacker") {
        goals += stats.goals || 0;
        assists += stats.assists || 0;
      } else if (stats.role === "goalkeeper") {
        defenses += stats.defenses || 0;
      }
    }
  });

  const baseStats = {
    teamId: player.currentTeamId ?? "",
    season: season ?? 0,
    competitionId: competitionId === "all" ? "all" : (competitionId ?? "all"),
    matchesPlayed,
    yellowCards,
    redCards,
  };

  if (player.position === "GK") {
    return {
      ...baseStats,
      role: "goalkeeper",
      defenses,
    };
  }

  return {
    ...baseStats,
    role: "attacker",
    goals,
    assists,
  };
};
export interface GenerateSkillsProps {
  position: Position;
  baseOverall: number;
}

export interface GetSkillValueProps {
  skills: PlayerSkills;
  skill: Skill;
}

export interface GetOverallExponentProps {
  overall: number;
}

export interface CalculateOverallProps {
  position: Position;
  skills: PlayerSkills;
}

export interface CalculateMarketValueProps {
  overall: number;
  age: number;
}

export interface GetForeignNationalitiesProps {
  currentNationality: Nationality;
}

export interface GetPlayerTeamProps {
  player: Player;
  teamsMap: Record<string, Team>;
}

export interface PlayerActionProps {
  player: Player;
}

const POSITION_SKILLS_MAP: Record<
  string,
  (baseFn: () => number) => Partial<PlayerSkills>
> = {
  GK: (base) => ({ reflexes: base() }),
  ZA: (base) => ({ defense: base() }),
  VOL: (base) => ({ defense: base() }),
  PE: (base) => ({ dribbling: base() }),
  PD: (base) => ({ dribbling: base() }),
  MA: (base) => ({ dribbling: base() }),
  CA: (base) => ({ dribbling: base() }),
  LE: (base) => ({ dribbling: base(), defense: base() }),
  LD: (base) => ({ dribbling: base(), defense: base() }),
  ME: (base) => ({ dribbling: base(), defense: base() }),
  MC: (base) => ({ dribbling: base(), defense: base() }),
  MD: (base) => ({ dribbling: base(), defense: base() }),
};

const skillValueBySkill: Record<Skill, (skills: PlayerSkills) => number> = {
  shooting: (skills) => skills.shooting,
  vision: (skills) => skills.vision,
  physical: (skills) => skills.physical,
  dribbling: (skills) => ("dribbling" in skills ? skills.dribbling : 0),
  defense: (skills) => ("defense" in skills ? skills.defense : 0),
  reflexes: (skills) => ("reflexes" in skills ? skills.reflexes : 0),
};

const getSkillValue = ({ skills, skill }: GetSkillValueProps): number =>
  skillValueBySkill[skill](skills);

const getOverallExponent = ({ overall }: GetOverallExponentProps): number => {
  if (overall >= 100) return 2.4;
  if (overall >= 90) return 2.2;
  return 2.1;
};

export const calculateOverall = ({
  position,
  skills,
}: CalculateOverallProps): number => {
  const positionData = getPositionsData("masculine")[position];
  if (!positionData || !positionData.skillsWeight) {
    throw PlayerGenerationError.invalidPosition(position);
  }

  const weights = positionData.skillsWeight;
  const skillsTotal = Object.entries(weights).reduce(
    (sum, [skill, weight]) =>
      sum + getSkillValue({ skills, skill: skill as Skill }) * weight,
    0,
  );
  return Math.round(skillsTotal);
};

export const calculateMarketValue = ({
  overall,
  age,
}: CalculateMarketValueProps): number => {
  const exponent = getOverallExponent({ overall });
  const baseOverallDiff = Math.max(1, overall - 50);
  const base = Math.pow(baseOverallDiff, exponent) * 8000;
  const ageMap = [
    { p: (a: number) => a < 21, m: 0.75 },
    { p: (a: number) => a < 26, m: 1.25 },
    { p: (a: number) => a > 33, m: 0.5 },
    { p: (a: number) => a > 30, m: 0.75 },
  ];

  const multiplier = ageMap.find(({ p }) => p(age))?.m ?? 1;
  if (overall < 50) return Math.floor(10000 * multiplier);
  return Math.floor(base * multiplier);
};

export const generateSkills = ({
  position,
  baseOverall,
}: GenerateSkillsProps): PlayerSkills => {
  const variance = () => Math.floor((Math.random() - 0.5) * 20);
  const base = () => Math.min(100, Math.max(10, baseOverall + variance()));
  const baseSkills = {
    shooting: base(),
    vision: base(),
    physical: base(),
  };

  const extraSkillsFn = POSITION_SKILLS_MAP[position];
  if (!extraSkillsFn) {
    throw PlayerGenerationError.invalidPosition(position);
  }

  const extraSkills = extraSkillsFn(base);
  return { ...baseSkills, ...extraSkills } as PlayerSkills;
};

const getForeignNationalities = ({
  currentNationality,
}: GetForeignNationalitiesProps): Nationality[] => {
  return (Object.keys(NATIONALITIES_DATA) as Nationality[]).filter(
    (nationality) => nationality !== currentNationality,
  );
};

export const getPlayerTeam = ({
  player,
  teamsMap,
}: GetPlayerTeamProps): Team | null => {
  if (!player.currentTeamId) return null;
  return teamsMap[player.currentTeamId] ?? null;
};

export const getPlayerClub = ({
  player,
  teamsMap,
}: GetPlayerTeamProps): Team | null => {
  const currentTeam = getPlayerTeam({ player, teamsMap });
  if (currentTeam?.type === "club") return currentTeam;

  return (
    Object.values(teamsMap).find(
      (team) =>
        team.type === "club" && team.squad.playerIds.includes(player.id),
    ) ?? null
  );
};

export const refreshPlayerStats = ({ player }: PlayerActionProps): Player => {
  const overall = calculateOverall({
    position: player.position,
    skills: player.currentSkills,
  });
  const value = calculateMarketValue({ overall, age: player.age });
  return { ...player, overall, value };
};

export const applyPlayerInjury = ({
  player,
  injury,
}: {
  player: Player;
  injury: Injury;
}): Player => {
  const availablePhysicalPenalty = Math.max(
    0,
    player.currentSkills.physical - 10,
  );
  const permanentPhysicalPenalty = Math.min(
    injury.permanentPhysicalPenalty,
    availablePhysicalPenalty,
  );
  const temporaryPhysicalPenalty = Math.min(
    injury.temporaryPhysicalPenalty,
    availablePhysicalPenalty - permanentPhysicalPenalty,
  );
  const appliedInjury = {
    ...injury,
    temporaryPhysicalPenalty,
    permanentPhysicalPenalty,
  };
  const updatedPlayer = {
    ...player,
    injury: appliedInjury,
    currentSkills: {
      ...player.currentSkills,
      physical:
        player.currentSkills.physical -
        temporaryPhysicalPenalty -
        permanentPhysicalPenalty,
    },
  };

  return refreshPlayerStats({ player: updatedPlayer });
};

export const recoverPlayerFromInjury = ({
  player,
}: PlayerActionProps): Player => {
  if (!player.injury) return player;

  const updatedPlayer = {
    ...player,
    injury: null,
    currentSkills: {
      ...player.currentSkills,
      physical: Math.min(
        100,
        player.currentSkills.physical + player.injury.temporaryPhysicalPenalty,
      ),
    },
  };

  return refreshPlayerStats({ player: updatedPlayer });
};

export const advanceYear = ({ player }: PlayerActionProps): Player => {
  const newAge = player.age + 1;
  let newPhysical = player.currentSkills.physical;

  if (newAge >= 31) {
    newPhysical = Math.max(10, newPhysical - 2);
  }

  const updatedPlayer = {
    ...player,
    age: newAge,
    currentSkills: { ...player.currentSkills, physical: newPhysical },
  };

  return refreshPlayerStats({ player: updatedPlayer });
};

export const advanceDay = ({ player }: PlayerActionProps): Player => {
  const newStamina = Math.min(
    player.stamina + player.currentSkills.physical / 5,
    100,
  );
  return {
    ...player,
    stamina: newStamina,
  };
};

export const advanceMonth = ({ player }: PlayerActionProps): Player => {
  let newPhysical = player.currentSkills.physical;
  if (player.age < 24 && Math.random() > 0.7) {
    newPhysical = Math.min(100, newPhysical + 1);
  }
  const updatedPlayer = {
    ...player,
    currentSkills: { ...player.currentSkills, physical: newPhysical },
  };
  return refreshPlayerStats({ player: updatedPlayer });
};

export const generatePlayer = async ({
  position,
  team,
  modality,
  startDate = "2026-01-01",
}: GeneratePlayerProps): Promise<Player> => {
  const foreignNationalities = getForeignNationalities({
    currentNationality: team.nationality,
  });
  const nationality: Nationality =
    team.type === "club" && Math.random() < 0.25
      ? getRandom({ array: foreignNationalities })
      : team.nationality;
  const nationalityData = NATIONALITIES_DATA[nationality];
  if (!nationalityData || !nationalityData.language) {
    throw PlayerGenerationError.invalidNationality(nationality);
  }
  const language = nationalityData.language;
  let namesModule;
  try {
    namesModule = await import(`../data/names/${language}`);
  } catch (error) {
    throw PlayerGenerationError.missingNameData(
      `File 'names/${language}' doesn't exist.`,
    );
  }

  const names = namesModule.default;
  const firstNames = names[modality];
  const lastnames = names.lastnames;
  if (!firstNames || firstNames.length === 0) {
    throw PlayerGenerationError.missingNameData(
      `${language} doesn't have a ${modality} names array.`,
    );
  }
  if (!lastnames || lastnames.length === 0) {
    throw PlayerGenerationError.missingNameData(
      `${language} doesn't have a lastnames array.`,
    );
  }

  const name = `${getRandom({ array: firstNames })} ${getRandom({ array: lastnames })}`;
  const age = 17 + Math.floor(Math.random() * 18);
  const currentSkills = generateSkills({
    position,
    baseOverall: team.overall,
  });
  const overall = calculateOverall({ position, skills: currentSkills });
  const value = calculateMarketValue({ overall, age });
  const contractOffer =
    team.type === "club"
      ? generateAIContractOffer({
          age,
          overall,
          value,
          maxWageCommitment: value * 0.25,
          isFreeAgent: false,
        })
      : null;

  return {
    id: crypto.randomUUID(),
    name,
    currentTeamId: team.id,
    position,
    age,
    overall,
    stamina: 100,
    injury: null,
    nationality,
    currentSkills,
    potentialSkills: currentSkills,
    history: {},
    value,
    market: { isTransferListed: false },
    contract: contractOffer
      ? createContractFromOffer(contractOffer, startDate)
      : null,
    trophies: {},
  };
};
