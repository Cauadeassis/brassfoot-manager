import { PositionGroup } from "../app/(game)/squad/page";
import { getCompetitionScope } from "../components/modals/competitions";
import NATIONALITIES_DATA, { Nationality } from "../data/nationalities";
import { CompetitionScope } from "../stores/useFilterStore";
import { CompetitionId, Region } from "../types/competition";
import { TeamType } from "../types/team";
import { AppLocale, defaultLocale } from "../i18n/locale";

const NATIONAL_LEAGUES: Partial<Record<CompetitionId, QuantityVariation>> = {
  BR_league: {
    singular: "Brasileirão",
    plural: "Brasileirões",
  },
  GB_league: {
    singular: "Premier League",
    plural: "Premier Leagues",
  },
  ES_league: {
    singular: "La Liga",
    plural: "La Ligas",
  },
  DE_league: {
    singular: "Bundesliga",
    plural: "Bundesligas",
  },
  IT_league: {
    singular: "SerieA",
    plural: "SerieA",
  },
  PT_league: {
    singular: "LigaPortugal",
    plural: "LigaPortugal",
  },
  AR_league: {
    singular: "LigaArgentina",
    plural: "LigaArgentina",
  },
};

const REGIONAL_CUPS: Partial<Record<CompetitionId, QuantityVariation>> = {
  worldCup: { singular: "Copa do Mundo", plural: "Copas do Mundo" },
  european_cup: { singular: "Eurocopa", plural: "Eurocopas" },
  northAmerican_cup: {
    singular: "Copa Ouro",
    plural: "Copas Ouro",
  },
  southAmerican_cup: {
    singular: "Copa América",
    plural: "Copas América",
  },
};

const REGIONAL_CLUBS_COMPETITIONS: Partial<
  Record<CompetitionId, QuantityVariation>
> = {
  european_clubs_competition: {
    singular: "Champions League",
    plural: "Champions Leagues",
  },
  southAmerican_clubs_competition: {
    singular: "Libertadores",
    plural: "Libertadores",
  },

  northAmerican_clubs_competition: {
    singular: "Copa dos Campeões",
    plural: "Copas dos Campeões",
  },
};

const NATIONAL_CUPS: Partial<Record<CompetitionId, QuantityVariation>> = {
  BR_cup: {
    singular: "Copa do Brasil",
    plural: "Copas do Brasil",
  },
  ES_cup: {
    singular: "Copa del Rey",
    plural: "Copas del Rey",
  },
};

const NATIONAL_SUPERCUPS: Partial<Record<CompetitionId, QuantityVariation>> = {
  BR_supercup: {
    singular: "Supercopa Rei",
    plural: "Supercopas Rei",
  },
};

export const COMPETITION_NAMES: Partial<
  Record<CompetitionId, QuantityVariation>
> = {
  worldClubs: { singular: "Mundial de Clubes", plural: "Mundiais de Clubes" },
  worldCupQualifiers: {
    singular: "Qualificatórias da Copa",
    plural: "Qualificatórias da Copa",
  },
  european_cupQualifiers: {
    singular: "Qualificatórias da Eurocopa",
    plural: "Qualificatórias da Eurocopa",
  },
  european_nations_competition: {
    singular: "Nations League",
    plural: "Nations Leagues",
  },
  ...NATIONAL_LEAGUES,
  ...NATIONAL_CUPS,
  ...NATIONAL_SUPERCUPS,
  ...REGIONAL_CUPS,
  ...REGIONAL_CLUBS_COMPETITIONS,
};

export const GROUP_LABELS: Record<PositionGroup, string> = {
  attackers: "Atacantes",
  goalkeepers: "Goleiros",
  defenders: "Defensores",
  midfielders: "Meio Campistas",
};

export const REGION_LABELS: Record<Region, string> = {
  southAmerican: "América do Sul",
  european: "Europa",
  northAmerican: "América do Norte",
  african: "África",
  asian: "Ásia",
};

interface GetLabelProps {
  length?: number;
  key: CompetitionId;
  locale?: AppLocale;
}

export interface QuantityVariation {
  singular: string;
  plural: string;
}

interface GenderVariation {
  masculine: string;
  feminine: string;
}
export const COMPETITION_TYPES_MAP: Record<string, string> = {
  league: "Liga",
  cup: "Copa",
  supercup: "Supercopa",
};

export const TEAMTYPES_NAMES: Record<TeamType, string> = {
  club: "clubes",
  national: "seleções",
};

export const COMPETITIONS_SCOPE_MAP: Record<CompetitionScope, string> = {
  national: "Nacionais",
  continental: "Continentais",
  world: "Mundiais",
};

const ENGLISH_COMPETITION_NAMES: Partial<
  Record<CompetitionId, QuantityVariation>
> = {
  worldClubs: {
    singular: "Club World Cup",
    plural: "Club World Cups",
  },
  worldCup: { singular: "World Cup", plural: "World Cups" },
  worldCupQualifiers: {
    singular: "World Cup Qualifiers",
    plural: "World Cup Qualifiers",
  },
  european_cup: {
    singular: "European Championship",
    plural: "European Championships",
  },
  european_cupQualifiers: {
    singular: "European Championship Qualifiers",
    plural: "European Championship Qualifiers",
  },
  european_nations_competition: {
    singular: "UEFA Nations League",
    plural: "UEFA Nations Leagues",
  },
  european_clubs_competition: {
    singular: "Champions League",
    plural: "Champions Leagues",
  },
  southAmerican_clubs_competition: {
    singular: "Copa Libertadores",
    plural: "Copa Libertadores",
  },
  northAmerican_clubs_competition: {
    singular: "CONCACAF Champions Cup",
    plural: "CONCACAF Champions Cups",
  },
  northAmerican_cup: {
    singular: "CONCACAF Gold Cup",
    plural: "CONCACAF Gold Cups",
  },
  southAmerican_cup: {
    singular: "Copa América",
    plural: "Copa Américas",
  },
  BR_league: { singular: "Brazilian League", plural: "Brazilian Leagues" },
  GB_league: { singular: "Premier League", plural: "Premier Leagues" },
  ES_league: { singular: "La Liga", plural: "La Liga" },
  DE_league: { singular: "Bundesliga", plural: "Bundesligas" },
  IT_league: { singular: "Serie A", plural: "Serie A" },
  PT_league: { singular: "Primeira Liga", plural: "Primeira Ligas" },
  AR_league: { singular: "Argentine League", plural: "Argentine Leagues" },
  BR_cup: { singular: "Copa do Brasil", plural: "Copa do Brasil" },
  ES_cup: { singular: "Copa del Rey", plural: "Copa del Rey" },
  BR_supercup: {
    singular: "Brazilian Super Cup",
    plural: "Brazilian Super Cups",
  },
};

const ENGLISH_DEMONYMS: Record<Nationality, string> = {
  BR: "Brazilian",
  CV: "Cape Verdean",
  SN: "Senegalese",
  CI: "Ivorian",
  MA: "Moroccan",
  JP: "Japanese",
  US: "American",
  MX: "Mexican",
  CA: "Canadian",
  AR: "Argentine",
  CO: "Colombian",
  UY: "Uruguayan",
  EC: "Ecuadorian",
  PY: "Paraguayan",
  CL: "Chilean",
  BO: "Bolivian",
  VE: "Venezuelan",
  PE: "Peruvian",
  PT: "Portuguese",
  ES: "Spanish",
  GB: "English",
  FR: "French",
  BE: "Belgian",
  IT: "Italian",
  DE: "German",
  NL: "Dutch",
  NO: "Norwegian",
  CH: "Swiss",
  SE: "Swedish",
};

export const getCompetitionName = ({
  length = 1,
  key,
  locale = defaultLocale,
}: GetLabelProps): string => {
  const [nationalityCode, compType, division] = key.split("_");
  const baseKey = `${nationalityCode}_${compType}` as CompetitionId;
  const competitionNames =
    locale === "en" ? ENGLISH_COMPETITION_NAMES : COMPETITION_NAMES;
  const staticName = competitionNames[key] || competitionNames[baseKey];
  let baseName = "";
  if (staticName) {
    baseName = length === 1 ? staticName.singular : staticName.plural;
  } else if (locale === "en") {
    const typeName: Record<string, string> = {
      league: "League",
      cup: "Cup",
      supercup: "Super Cup",
    };
    const demonym = ENGLISH_DEMONYMS[nationalityCode as Nationality];
    const typeNameValue = typeName[compType];
    if (!typeNameValue || !demonym) {
      throw new Error(`Invalid competition id: ${key}`);
    }
    baseName = `${demonym} ${typeNameValue}`;
  } else {
    const baseType = COMPETITION_TYPES_MAP[compType];
    const nationalityData = NATIONALITIES_DATA[nationalityCode as Nationality];
    if (!baseType || !nationalityData) {
      throw new Error(`Id de competição inválido: ${key}`);
    }
    const typeWord = baseType.charAt(0).toUpperCase() + baseType.slice(1);
    const demonymBase = nationalityData.demonym.feminine;
    const demonymWord =
      demonymBase.charAt(0).toUpperCase() + demonymBase.slice(1);
    baseName =
      length === 1
        ? `${typeWord} ${demonymWord}`
        : `${typeWord}s ${demonymWord}s`;
  }
  if (nationalityCode === "BR" && compType === "league" && division) {
    return `${baseName} Série ${division.toUpperCase()}`;
  }
  return baseName;
};
