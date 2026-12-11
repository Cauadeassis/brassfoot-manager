import useGameStore from "../stores/useGameStore";
import { GameState } from "../types/state";
import { Player } from "../types/player";
import { Team } from "../types/team";

function createTeam(
  id: string,
  type: Team["type"],
  nationality: Team["nationality"],
): Team {
  return {
    id,
    name: id,
    type,
    nationality,
    shield: "",
    division: "A",
    description: "",
    overall: 80,
    rankingScore: 1280,
    money: 0,
    uniformDesign: {
      design: "monoColor",
      colors: { primary: "#000000", number: "#ffffff" },
    },
    history: {},
    trophies: {},
    squad: { playerIds: [], starterIds: [], playerShirts: {} },
    tactics: {
      formation: "4-3-3",
      style: "balanced",
      captainId: null,
      takers: { penalty: null, freeKick: null, corner: null },
    },
  };
}

function createPlayer(
  id: string,
  nationality: Player["nationality"],
  currentTeamId: string | null,
): Player {
  const skills = {
    reflexes: 70,
    shooting: 70,
    vision: 70,
    physical: 70,
  };
  return {
    id,
    name: id,
    currentTeamId,
    position: "GK",
    age: 24,
    nationality,
    overall: 70,
    currentSkills: skills,
    potentialSkills: skills,
    value: 1000,
    contract: null,
    stamina: 100,
    history: {},
    trophies: {},
  };
}

function createState(
  nationalTeam: Team,
  players: Record<string, Player>,
): GameState {
  const club = createTeam("club-fr", "club", "FR");
  return {
    careerId: "career-1",
    playTimeSeconds: 0,
    currentDate: "2026-01-01",
    modality: "masculine",
    season: 2026,
    status: "IDLE",
    userTeamId: nationalTeam.id,
    teams: { [club.id]: club, [nationalTeam.id]: nationalTeam },
    players,
    payrollSalaryDays: {},
    competitions: [],
    competitionHistory: {},
    calendar: [],
    notifications: [],
    results: [],
  };
}

describe("national team call-up actions", () => {
  afterEach(() => {
    useGameStore.getState().resetGame();
  });

  it("calls up and releases players without changing their club ownership", () => {
    const nationalTeam = createTeam("france", "national", "FR");
    const player = createPlayer("player-1", "FR", "club-fr");
    useGameStore
      .getState()
      .loadState({ state: createState(nationalTeam, { [player.id]: player }) });

    expect(useGameStore.getState().callUpPlayer(player.id)).toBe("called-up");
    expect(useGameStore.getState().teams.france.squad.playerIds).toContain(
      player.id,
    );
    expect(useGameStore.getState().players[player.id].currentTeamId).toBe(
      "club-fr",
    );

    expect(useGameStore.getState().releaseNationalPlayer(player.id)).toBe(true);
    expect(useGameStore.getState().teams.france.squad.playerIds).not.toContain(
      player.id,
    );
    expect(useGameStore.getState().players[player.id].currentTeamId).toBe(
      "club-fr",
    );
  });

  it("rejects players with another nationality and does not exceed 26 players", () => {
    const nationalTeam = createTeam("france", "national", "FR");
    const existingIds = Array.from(
      { length: 26 },
      (_, index) => `player-${index}`,
    );
    nationalTeam.squad.playerIds = existingIds;
    const players = Object.fromEntries(
      existingIds.map((id) => [id, createPlayer(id, "FR", null)]),
    );
    players["wrong-nationality"] = createPlayer(
      "wrong-nationality",
      "BR",
      null,
    );
    players["extra-player"] = createPlayer("extra-player", "FR", null);
    useGameStore
      .getState()
      .loadState({ state: createState(nationalTeam, players) });

    expect(useGameStore.getState().callUpPlayer("wrong-nationality")).toBe(
      "wrong-nationality",
    );
    expect(useGameStore.getState().callUpPlayer("extra-player")).toBe(
      "squad-full",
    );
    expect(useGameStore.getState().teams.france.squad.playerIds).toHaveLength(
      26,
    );
  });
});
