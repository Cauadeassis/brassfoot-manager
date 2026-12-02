interface InvalidNationalityProps {
  nationality: string;
  name: string;
}

interface CompetitionGenerationFailed {
  competitionId: string;
  details: string;
}

export class SeasonGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeasonGenerationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static missingTeams() {
    return new SeasonGenerationError(
      "Teams list for generating the season is empty.",
    );
  }

  static invalidNationality({ nationality, name }: InvalidNationalityProps) {
    return new SeasonGenerationError(
      `The nationality ${nationality}, from ${name} isn't supported.`,
    );
  }

  static unknownEligibilityRule(rule: string) {
    return new SeasonGenerationError(`Unknow eligibility rule: ${rule}.`);
  }

  static competitionGenerationFailed({
    competitionId,
    details,
  }: CompetitionGenerationFailed) {
    return new SeasonGenerationError(
      `Couldn't generate ${competitionId}. ${details}`,
    );
  }
}
