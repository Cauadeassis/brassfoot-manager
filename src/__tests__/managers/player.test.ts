import {
  advanceDay,
  advanceMonth,
  advanceYear,
  getPlayerClub,
  getPlayerTeam,
} from "../../gameEngine/player";
import { Player } from "../../types/player";
import { Team } from "../../types/team";

describe("getPlayerTeam", () => {
  const mockTeam = { id: "team-1", name: "Brasil" } as any;
  const teamsMap = { "team-1": mockTeam };

  it("Should return team", () => {
    const player = { currentTeamId: "team-1" } as any;
    expect(getPlayerTeam({ player, teamsMap })).toBe(mockTeam);
  });

  describe("getPlayerClub", () => {
    const club = {
      id: "club-1",
      type: "club",
      squad: { playerIds: ["player-1"] },
    } as Team;
    const nationalTeam = {
      id: "national-1",
      type: "national",
      squad: { playerIds: ["player-1"] },
    } as Team;

    it("prefers the player's current club over a national team squad", () => {
      const player = {
        id: "player-1",
        currentTeamId: "club-1",
      } as Player;

      expect(
        getPlayerClub({
          player,
          teamsMap: { [club.id]: club, [nationalTeam.id]: nationalTeam },
        }),
      ).toBe(club);
    });

    it("finds the club roster when the current team points to a national team", () => {
      const player = {
        id: "player-1",
        currentTeamId: "national-1",
      } as Player;

      expect(
        getPlayerClub({
          player,
          teamsMap: { [club.id]: club, [nationalTeam.id]: nationalTeam },
        }),
      ).toBe(club);
    });

    it("returns null for a free agent without club membership", () => {
      const player = {
        id: "free-player",
        currentTeamId: null,
      } as Player;

      expect(
        getPlayerClub({ player, teamsMap: { [club.id]: club } }),
      ).toBeNull();
    });
  });

  it("Should return null if player does not have a team or the team is invalid", () => {
    expect(
      getPlayerTeam({ player: { currentTeamId: null } as any, teamsMap }),
    ).toBeNull();
    expect(
      getPlayerTeam({ player: { currentTeamId: "team-2" } as any, teamsMap }),
    ).toBeNull();
  });
});
describe("Progression (advanceYear & advanceMonth)", () => {
  const mockPlayer = {
    id: "p1",
    position: "GK",
    age: 30,
    stamina: 50,
    currentSkills: { reflexes: 80, physical: 50 },
  } as any;

  it("advanceYear should increase age and update skills", () => {
    const updated = advanceYear({ player: mockPlayer });
    expect(updated.age).toBe(31);
    expect(updated.currentSkills.physical).toBe(48);
  });

  it("advanceDay should update stamina", () => {
    const updated = advanceDay({ player: mockPlayer });
    expect(updated.stamina).toBe(60);
  });

  it("advanceMonth should increase young players physical", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.8);
    const youngPlayer = { ...mockPlayer, age: 20 };
    const updated = advanceMonth({ player: youngPlayer });
    expect(updated.currentSkills.physical).toBe(51);
  });
});
