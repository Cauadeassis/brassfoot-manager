import getPositionsData from "../gameEngine/generators/positions";
import { formatMoney } from "../utils";

describe("localized presentation helpers", () => {
  it("translates position labels without changing Portuguese defaults", () => {
    expect(getPositionsData("masculine").GK.label).toEqual({
      singular: "Goleiro",
      plural: "Goleiros",
    });
    expect(getPositionsData("masculine", "en").GK.label).toEqual({
      singular: "Goalkeeper",
      plural: "Goalkeepers",
    });
  });

  it("formats money using the requested locale", () => {
    expect(formatMoney(123.4, 1, "pt-BR")).toBe("123,4");
    expect(formatMoney(123.4, 1, "en")).toBe("123.4");
  });
});
