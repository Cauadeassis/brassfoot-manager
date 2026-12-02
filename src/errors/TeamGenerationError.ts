interface InvalidNationalityProps {
  nationality: string;
  name: string;
}

export class TeamGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TeamGenerationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static missingTemplate(type: string) {
    return new TeamGenerationError(`Couldn't get template for ${type}.`);
  }

  static missingGoalkeeper(teamName: string) {
    return new TeamGenerationError(
      `${teamName} doesn't have a starter goalkeeper.`,
    );
  }

  static invalidNationality({ nationality, name }: InvalidNationalityProps) {
    return new TeamGenerationError(
      `Nationality ${nationality}, from ${name}, is not supported.`,
    );
  }

  static missingPositionsData(modality: string) {
    return new TeamGenerationError(`Couldn't find ${modality} POSITIONS_DATA.`);
  }
}
