export class TransferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransferError";
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static missingBuyerAndSeller() {
    return new TransferError(`Missing buyer and seller`);
  }

  static invalidPlayer(name: string) {
    return new TransferError(`Player ${name} is not free in the market`);
  }

  static playerNotFound(name: string) {
    return new TransferError(`Player ${name} not found in origin team`);
  }

  static missingMoney() {
    return new TransferError(`Team does not have money enough`);
  }
}
