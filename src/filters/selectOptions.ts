import getPositionsData from "../gameEngine/generators/positions";
import NATIONALITIES_DATA from "../data/nationalities";
import { Region } from "../types/competition";
import { Position } from "../types/player";
import { PositionGroup } from "../app/(game)/squad/page";
import FORMATIONS_DATA from "../data/formations";
import {
  COMPETITION_TYPES_MAP,
  COMPETITIONS_SCOPE_MAP,
  GROUP_LABELS,
  REGION_LABELS,
} from "./labels";
import { Modality } from "../types/team";
import type { AppLocale } from "../i18n/locale";
import { CompetitionScope } from "../stores/useFilterStore";

export interface SelectOption {
  value: string | number | "all";
  label: string | number;
  labelKey?: OptionLabelKey;
}

export type OptionLabelKey =
  | "allRegions"
  | "southAmerican"
  | "european"
  | "northAmerican"
  | "african"
  | "asian"
  | "allTypes"
  | "league"
  | "cup"
  | "supercup"
  | "allCompetitions"
  | "national"
  | "continental"
  | "world"
  | "clubs"
  | "nationalTeams"
  | "attackers"
  | "goalkeepers"
  | "defenders"
  | "midfielders"
  | "allPlayers"
  | "byOverall"
  | "byPosition"
  | "byAge"
  | "starters"
  | "reserves"
  | "allRounds"
  | "allMonths"
  | "month1"
  | "month2"
  | "month3"
  | "month4"
  | "month5"
  | "month6"
  | "month7"
  | "month8"
  | "month9"
  | "month10"
  | "month11"
  | "month12"
  | "allPositions"
  | "allTeams"
  | "allCountries"
  | "balanced"
  | "offensive"
  | "defensive"
  | "positionGK"
  | "positionZA"
  | "positionLD"
  | "positionLE"
  | "positionVOL"
  | "positionMA"
  | "positionMD"
  | "positionMC"
  | "positionME"
  | "positionPE"
  | "positionPD"
  | "positionCA";
const regionKeys = Object.keys(REGION_LABELS) as Region[];

export const regionOptions: SelectOption[] = [
  { value: "all", label: "Todas as regiões", labelKey: "allRegions" },
  ...regionKeys.map((region) => ({
    value: region,
    label: REGION_LABELS[region],
    labelKey: region,
  })),
];

export const competitionTypes = Object.keys(COMPETITION_TYPES_MAP);

export const COMPETITION_TYPE_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todas", labelKey: "allTypes" },
  ...competitionTypes.map((competition) => ({
    value: competition,
    label: COMPETITION_TYPES_MAP[competition],
    labelKey: competition as OptionLabelKey,
  })),
];

const COMPETITIONS_SCOPE = Object.keys(
  COMPETITIONS_SCOPE_MAP,
) as CompetitionScope[];

export const COMPETITION_SCOPE_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todas competições", labelKey: "allCompetitions" },
  ...COMPETITIONS_SCOPE.map((competitionType) => ({
    value: competitionType,
    label: COMPETITIONS_SCOPE_MAP[competitionType],
    labelKey: competitionType as OptionLabelKey,
  })),
];

const groupKeys = Object.keys(GROUP_LABELS) as PositionGroup[];
export const positionGroupOptions: SelectOption[] = [
  { value: "all", label: "Todos", labelKey: "allPlayers" },
  ...groupKeys.map((group) => ({
    value: group,
    label: GROUP_LABELS[group],
    labelKey: group,
  })),
];

export const playerSortOptions: SelectOption[] = [
  { value: "overall", label: "Por Overall", labelKey: "byOverall" },
  { value: "position", label: "Por Posição", labelKey: "byPosition" },
  { value: "age", label: "Por Idade", labelKey: "byAge" },
];
export const lineupOptions: SelectOption[] = [
  { value: "all", label: "Todos", labelKey: "allPlayers" },
  { value: "starters", label: "Titulares", labelKey: "starters" },
  { value: "reserves", label: "Reservas", labelKey: "reserves" },
];

export const teamTypeOptions: SelectOption[] = [
  { value: "club", label: "Clubes", labelKey: "clubs" },
  { value: "national", label: "Seleções", labelKey: "nationalTeams" },
];

export const divisionOptions: SelectOption[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
];

export function getRoundsOptions(roundNumbers: number[]): SelectOption[] {
  const baseOption: SelectOption[] = [
    { value: "all", label: "Todas as Rodadas", labelKey: "allRounds" },
  ];
  const dynamicOptions: SelectOption[] = roundNumbers.map((roundNumber) => ({
    value: roundNumber,
    label: roundNumber,
  }));
  return [...baseOption, ...dynamicOptions];
}

export const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
function getMonthsOptions(): SelectOption[] {
  return [
    { value: "all", label: "Todos os Meses", labelKey: "allMonths" },
    ...MONTHS.map((month, index) => ({
      value: index,
      label: month,
      labelKey: `month${index + 1}` as OptionLabelKey,
    })),
  ];
}

export const monthsOptions = getMonthsOptions();

interface GetPositionsOptionsProps {
  modality: Modality;
  locale?: AppLocale;
}

export function getPositionsOptions({
  modality = "masculine",
  locale = "pt-BR",
}: GetPositionsOptionsProps): SelectOption[] {
  const POSITIONS_DATA = getPositionsData(modality, locale);
  return [
    { value: "all", label: "Todas as Posições", labelKey: "allPositions" },
    ...(Object.keys(POSITIONS_DATA) as Position[]).map((position) => ({
      value: position,
      label: `${POSITIONS_DATA[position].label.plural}`,
      labelKey: `position${position}` as OptionLabelKey,
    })),
  ];
}
interface SimplifiedTeam {
  id: string;
  name: string;
}

interface GetTeamOptionsProps {
  teams: SimplifiedTeam[];
  userTeamId?: string | null;
}

export function getTeamsOptions({
  teams,
  userTeamId = null,
}: GetTeamOptionsProps): SelectOption[] {
  const baseOption = [
    { value: "all", label: "Todos os times", labelKey: "allTeams" as const },
  ];
  const dynamicOptions = teams
    .filter((team) => team.id !== userTeamId)
    .map((team) => ({ value: team.id, label: team.name }));

  return [...baseOption, ...dynamicOptions];
}

interface GetNationalityOptionsProps {
  region?: Region | "all";
  locale?: AppLocale;
}

export function getNationalityOptions({
  region = "all",
  locale = "pt-BR",
}: GetNationalityOptionsProps): SelectOption[] {
  const allNationalities = Object.entries(NATIONALITIES_DATA);
  const filteredEntries =
    region === "all"
      ? allNationalities
      : allNationalities.filter(([_, data]) => data.region === region);
  const countryNames = new Intl.DisplayNames(locale, { type: "region" });
  return [
    { value: "all", label: "Todos os países", labelKey: "allCountries" },
    ...filteredEntries.map(([key]) => ({
      value: key,
      label: countryNames.of(key) ?? key,
    })),
  ];
}

export const formationOptions: SelectOption[] = Object.keys(
  FORMATIONS_DATA,
).map((formation) => ({
  value: formation,
  label: formation,
}));
export const playStyleOptions: SelectOption[] = [
  { value: "balanced", label: "Equilibrado", labelKey: "balanced" },
  { value: "offensive", label: "Ofensivo", labelKey: "offensive" },
  { value: "defensive", label: "Defensivo", labelKey: "defensive" },
];
