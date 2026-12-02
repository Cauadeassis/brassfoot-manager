import { CompetitionId } from "../types/competition";

export class CalendarGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalendarGenerationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static unsupportedFormat(format: string) {
    return new CalendarGenerationError(
      `The format ${format} is not supported.`,
    );
  }

  static missingTeams() {
    return new CalendarGenerationError(
      "Teams list for generating the calendar is empty.",
    );
  }

  static missingCompetitions() {
    return new CalendarGenerationError(
      "Competitions list for generating the calendar is empty.",
    );
  }

  static overlappingDates(competitionId: CompetitionId) {
    return new CalendarGenerationError(`Dates conflit in ${competitionId}.`);
  }
}
