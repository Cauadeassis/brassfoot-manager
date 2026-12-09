import NATIONALITIES_DATA from "../../data/nationalities";
import { SeasonGenerationError } from "../../errors";
import { CompetitionEligibility } from "../../types/competition";
import { Team } from "../../types/team";

type Criteria = keyof CompetitionEligibility;
const ELIGIBILITY_KEYS: Criteria[] = [
  "teamType",
  "nationality",
  "division",
  "region",
];

export function isEligible({
  team,
  eligibility,
}: {
  team: Team;
  eligibility: CompetitionEligibility;
}): boolean {
  const unknownKey = Object.keys(eligibility).find(
    (key) => !ELIGIBILITY_KEYS.some((knownKey) => knownKey === key),
  );
  if (unknownKey) {
    throw SeasonGenerationError.unknownEligibilityRule(unknownKey);
  }

  if (eligibility.teamType && team.type !== eligibility.teamType) return false;
  if (eligibility.nationality && team.nationality !== eligibility.nationality) {
    return false;
  }
  if (eligibility.division && team.division !== eligibility.division) {
    return false;
  }
  if (eligibility.region) {
    const { nationality, name } = team;
    const region = NATIONALITIES_DATA[nationality]?.region;
    if (!region) {
      throw SeasonGenerationError.invalidNationality({ nationality, name });
    }

    if (region !== eligibility.region) return false;
  }

  return true;
}
