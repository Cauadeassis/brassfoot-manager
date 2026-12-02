export class MatchSimulationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MatchSimulationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static missingUserTeam() {
    return new MatchSimulationError("User team is not defined");
  }

  static noMatchesAvailable() {
    return new MatchSimulationError("There is no available match.");
  }

  static dateMismatch(matchDate: string, currentDate: string) {
    return new MatchSimulationError(
      `Dates mismatch. Match date (${matchDate}) does not match the current date (${currentDate}).`,
    );
  }
}
