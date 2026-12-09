export class MatchSimulationError extends Error {
  constructor(
    message: string,
    readonly code?: "insufficientPlayers" | "missingGoalkeeper",
  ) {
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

  static insufficientPlayers() {
    return new MatchSimulationError(
      "At least seven available players are required to start a match.",
      "insufficientPlayers",
    );
  }

  static missingGoalkeeper() {
    return new MatchSimulationError(
      "A starting goalkeeper is required to start a match.",
      "missingGoalkeeper",
    );
  }
}
