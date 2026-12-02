import { Position } from "../../types/player";
import { Modality } from "../../types/team";
import type { AppLocale } from "../../i18n/locale";
import {
  CAData,
  GKData,
  LDData,
  LEData,
  MAData,
  MCData,
  MDData,
  MEData,
  PDData,
  PEData,
  PositionData,
  RawPositionData,
  VOLData,
  ZAData,
} from "../../data/positions";

export const CORNER_TAKERS: Position[] = ["MA", "PE", "PD"];
export const CORNER_HEADERS: Position[] = ["ZA", "CA", "VOL", "LD", "LE"];
export const ATTACKERS: Position[] = ["CA", "PE", "PD", "MA"];

const pluralExceptions: Partial<Record<Position, string>> = {
  LD: "Laterais Direitos",
  LE: "Laterais Esquerdos",
  MA: "Meias Armadores",
  MD: "Meias Direitos",
  MC: "Meias Centrais",
  ME: "Meias Esquerdos",
  PE: "Pontas Esquerdas",
  PD: "Pontas Direitas",
};

const pluralGenderExceptions: Position[] = ["MC", "PE", "PD"];
const genderExceptions: Position[] = ["VOL", "MC", "PE", "PD", "CA"];
const englishLabels: Record<Position, string> = {
  GK: "Goalkeeper",
  ZA: "Center Back",
  LD: "Right Back",
  LE: "Left Back",
  VOL: "Defensive Midfielder",
  MA: "Attacking Midfielder",
  MD: "Right Midfielder",
  MC: "Central Midfielder",
  ME: "Left Midfielder",
  PE: "Left Winger",
  PD: "Right Winger",
  CA: "Striker",
};

function getFeminineSingular(position: Position, singular: string): string {
  if (genderExceptions.includes(position)) return singular;
  if (singular.endsWith("o")) return singular.slice(0, -1) + "a";
  return singular + "a";
}

function getFemininePlural(
  position: Position,
  feminineSingular: string,
): string {
  if (pluralGenderExceptions.includes(position))
    return pluralExceptions[position]!;
  return pluralExceptions[position]
    ? pluralExceptions[position].slice(0, -2) + "as"
    : `${feminineSingular}s`;
}
export function getPositionPlural(
  positionKey: Position,
  singularLabel: string,
): string {
  return pluralExceptions[positionKey]
    ? pluralExceptions[positionKey]
    : `${singularLabel}s`;
}

interface BuildPositionProps {
  key: Position;
  data: RawPositionData;
  modality: Modality;
  locale: AppLocale;
}
function buildPosition({
  key,
  data,
  modality,
  locale,
}: BuildPositionProps): PositionData {
  if (!data || !data.label) {
    throw new Error(
      `Dados de posição inválidos ou ausentes para a chave: ${key}`,
    );
  }
  const isFeminine = modality === "feminine";
  const singular =
    locale === "en"
      ? englishLabels[key]
      : isFeminine
        ? getFeminineSingular(key, data.label)
        : data.label;
  const plural =
    locale === "en"
      ? `${singular}s`
      : isFeminine
        ? getFemininePlural(key, singular)
        : getPositionPlural(key, data.label);
  return {
    ...data,
    label: { singular, plural },
  };
}
export default function getPositionsData(
  modality: Modality,
  locale: AppLocale = "pt-BR",
): Record<Position, PositionData> {
  return {
    GK: buildPosition({ key: "GK", data: GKData, modality, locale }),
    ZA: buildPosition({ key: "ZA", data: ZAData, modality, locale }),
    LD: buildPosition({ key: "LD", data: LDData, modality, locale }),
    LE: buildPosition({ key: "LE", data: LEData, modality, locale }),
    VOL: buildPosition({ key: "VOL", data: VOLData, modality, locale }),
    MA: buildPosition({ key: "MA", data: MAData, modality, locale }),
    MD: buildPosition({ key: "MD", data: MDData, modality, locale }),
    MC: buildPosition({ key: "MC", data: MCData, modality, locale }),
    ME: buildPosition({ key: "ME", data: MEData, modality, locale }),
    PE: buildPosition({ key: "PE", data: PEData, modality, locale }),
    PD: buildPosition({ key: "PD", data: PDData, modality, locale }),
    CA: buildPosition({ key: "CA", data: CAData, modality, locale }),
  };
}

export const POSITIONS = Object.keys(
  getPositionsData("masculine"),
) as Position[];
