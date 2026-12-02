export class PlayerGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlayerGenerationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static invalidPosition(position: string) {
    return new PlayerGenerationError(`Invalid position: ${position}`);
  }

  static invalidNationality(nationality: string) {
    return new PlayerGenerationError(
      `Nationality ${nationality} is not supported.`,
    );
  }

  static missingNameData(additionalMessage: string) {
    return new PlayerGenerationError(
      `Couldn't load names. ${additionalMessage}`,
    );
  }
}
