import getPositionsData from "../gameEngine/generators/positions";
import { formatMoney } from "../utils";
import { createBaseTeam, generateTeam } from "../gameEngine/team";
import { getTeamName, getTeamDescription } from "../i18n/teams";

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

  it("translates national team names and descriptions", () => {
    const base = createBaseTeam({
      name: "França",
      shield: "/flags/europe/France.svg",
      division: { masculine: "A", feminine: "A" },
      overall: { masculine: 96, feminine: 80 },
      money: 220_000_000,
      type: "national",
      nationality: "FR",
      description:
        "Bicampeã mundial, com um craque pra cada posição... você quer jogar no modo fácil, né?",
    });
    const team = generateTeam({ baseData: base, modality: "masculine" });

    expect(getTeamName(team, "pt-BR")).toBe("França");
    expect(getTeamName(team, "en")).toBe("France");
    expect(getTeamDescription(team, "en")).toContain("Two-time world champions");
  });

  it("translates club names and descriptions", () => {
    const base = createBaseTeam({
      name: "Arsenal",
      shield: "/clubs/europe/GB/Arsenal.svg",
      division: { masculine: "A", feminine: "A" },
      overall: { masculine: 90, feminine: 96 },
      money: 220_000_000,
      type: "club",
      nationality: "GB",
      description:
        "Com um futebol vistoso e jovem, o Arsenal busca finalmente conquistar a Europa",
    });
    const team = generateTeam({ baseData: base, modality: "masculine" });

    expect(getTeamName(team, "en")).toBe("Arsenal");
    expect(getTeamDescription(team, "en")).toContain("European glory");
  });

  it("formats money using the requested locale", () => {
    expect(formatMoney(123.4, 1, "pt-BR")).toBe("123,4");
    expect(formatMoney(123.4, 1, "en")).toBe("123.4");
  });
});
