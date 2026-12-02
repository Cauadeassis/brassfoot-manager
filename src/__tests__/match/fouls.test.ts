import {
  FOUL_DUEL_POSITIONS,
  FOUL_INTENSITY_RISK_FACTORS,
  simulateFoul,
} from "../../gameEngine/match/fouls";
import { Player, Position } from "../../types/player";

const createPlayer = (id: string, position: Position): Player =>
  ({
    id,
    position,
    stamina: 100,
    injury: null,
    currentSkills: { physical: 80, shooting: 50, vision: 50 },
  }) as Player;

describe("Foul simulation", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("chooses an opposing player from an eligible duel position", () => {
    jest
      .spyOn(Math, "random")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99);
    const winger = createPlayer("winger", "PE");
    const fullback = createPlayer("fullback", "LE");
    const midfielder = createPlayer("midfielder", "MC");

    const foul = simulateFoul({
      fouledTeamPlayers: [winger],
      opposingTeamPlayers: [fullback, midfielder],
    });

    expect(foul).toEqual({
      playerSuffered: winger,
      playerCommitted: fullback,
      distanceFromGoal: expect.closeTo(39.65),
      setPiece: "free_kick",
      nature: "malicious",
      intensity: "moderate",
      card: "red",
      injury: null,
    });
  });

  it("returns null when the selected player has no eligible opposing duel", () => {
    jest.spyOn(Math, "random").mockReturnValue(0);

    expect(
      simulateFoul({
        fouledTeamPlayers: [createPlayer("goalkeeper", "GK")],
        opposingTeamPlayers: [createPlayer("striker", "CA")],
      }),
    ).toBeNull();
  });

  it("generates an injury from a hard foul and records its recovery effects", () => {
    jest
      .spyOn(Math, "random")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99);
    const victim = createPlayer("victim", "PE");
    victim.currentSkills.physical = 10;
    victim.stamina = 0;
    const tackler = createPlayer("tackler", "LE");
    tackler.currentSkills.physical = 90;
    tackler.stamina = 0;

    const foul = simulateFoul({
      fouledTeamPlayers: [victim],
      opposingTeamPlayers: [tackler],
    });

    expect(foul?.intensity).toBe("hard");
    expect(foul?.injury).toEqual({
      severity: "high",
      remainingWeeks: 12,
      temporaryPhysicalPenalty: 10,
      permanentPhysicalPenalty: 2,
    });
  });

  it("returns null when either team has no players on the field", () => {
    expect(
      simulateFoul({
        fouledTeamPlayers: [],
        opposingTeamPlayers: [createPlayer("defender", "ZA")],
      }),
    ).toBeNull();
    expect(
      simulateFoul({
        fouledTeamPlayers: [createPlayer("striker", "CA")],
        opposingTeamPlayers: [],
      }),
    ).toBeNull();
  });

  it("provides duel and intensity risk mappings", () => {
    expect(FOUL_DUEL_POSITIONS.PE).toEqual(["LE", "LD", "ZA"]);
    expect(FOUL_DUEL_POSITIONS.MC).toContain("VOL");
    expect(FOUL_INTENSITY_RISK_FACTORS).toEqual({
      light: 0.25,
      moderate: 0.6,
      hard: 1,
    });
  });
});
