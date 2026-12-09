import getPositionsData from "../gameEngine/generators/positions";
import {
  getAvailableNationalPlayers,
  MAX_NATIONAL_TEAM_SQUAD_SIZE,
  populateNationalTeams,
} from "../gameEngine/nationalTeams";
import { generateEvents } from "../gameEngine/match/events/generator";
import { Player, Position } from "../types/player";
import { Team } from "../types/team";
import TEAMS from "../data/teams";

function createTeam(id: string, type: Team["type"]): Team {
  return {
    id,
    name: id,
    type,
    nationality: "FR",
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

function createPlayer({
  id,
  position,
  overall,
  teamId,
}: {
  id: string;
  position: Position;
  overall: number;
  teamId: string;
}): Player {
  const skills =
    position === "GK"
      ? {
          reflexes: overall,
          shooting: overall,
          vision: overall,
          physical: overall,
        }
      : {
          shooting: overall,
          vision: overall,
          physical: overall,
          dribbling: overall,
          defense: overall,
        };

  return {
    id,
    name: id,
    currentTeamId: teamId,
    position,
    age: 24,
    nationality: "FR",
    overall,
    currentSkills: skills,
    potentialSkills: skills,
    value: 1000,
    contract: null,
    stamina: 100,
    history: {},
    trophies: {},
  };
}

function createClubPlayerPool(clubId: string): Record<string, Player> {
  const positionData = getPositionsData("masculine");
  const players: Record<string, Player> = {};

  for (const [position, data] of Object.entries(positionData) as [
    Position,
    (typeof positionData)[Position],
  ][]) {
    for (let index = 0; index < data.max; index++) {
      const id = `${position}-${index}`;
      players[id] = createPlayer({
        id,
        position,
        overall: 60 + index,
        teamId: clubId,
      });
    }
  }

  return players;
}

describe("national team roster generation", () => {
  it("limits available call-up results to 20 after sorting", () => {
    const nationalTeam = createTeam("france", "national");
    const players = Object.fromEntries(
      Array.from({ length: 25 }, (_, index) => {
        const player = createPlayer({
          id: `player-${index}`,
          position: "GK",
          overall: 50 + index,
          teamId: "club-fr",
        });
        return [player.id, player];
      }),
    );

    const results = getAvailableNationalPlayers({
      team: nationalTeam,
      players,
      position: "all",
      teamId: "all",
      searchQuery: "",
      sortKey: "overall",
      sortDirection: "desc",
    });

    expect(results).toHaveLength(20);
    expect(results[0].overall).toBe(74);
    expect(results[19].overall).toBe(55);
  });

  it("includes national teams in new-career selection data", () => {
    expect(Object.values(TEAMS).some((team) => team.type === "national")).toBe(
      true,
    );
  });

  it("calls up the best eligible players by position without changing club ownership", async () => {
    const club = createTeam("club-fr", "club");
    const nationalTeam = createTeam("france", "national");
    const players = createClubPlayerPool(club.id);
    players["best-gk"] = createPlayer({
      id: "best-gk",
      position: "GK",
      overall: 99,
      teamId: club.id,
    });
    const teams = { [club.id]: club, [nationalTeam.id]: nationalTeam };

    await populateNationalTeams({
      teams,
      players,
      modality: "masculine",
      userTeamId: nationalTeam.id,
      preference: "automatic",
      startDate: "2026-01-01",
    });

    expect(teams[nationalTeam.id].squad.playerIds).toHaveLength(
      MAX_NATIONAL_TEAM_SQUAD_SIZE,
    );
    expect(teams[nationalTeam.id].squad.playerIds).toContain("best-gk");
    expect(teams[nationalTeam.id].squad.starterIds).toHaveLength(11);
    expect(players["best-gk"].currentTeamId).toBe(club.id);
  });

  it("leaves the selected national team empty for manual squad building", async () => {
    const club = createTeam("club-fr", "club");
    const nationalTeam = createTeam("france", "national");
    const players = createClubPlayerPool(club.id);
    const teams = { [club.id]: club, [nationalTeam.id]: nationalTeam };

    await populateNationalTeams({
      teams,
      players,
      modality: "masculine",
      userTeamId: nationalTeam.id,
      preference: "manual",
      startDate: "2026-01-01",
    });

    expect(teams[nationalTeam.id].squad.playerIds).toEqual([]);
    expect(teams[nationalTeam.id].squad.starterIds).toEqual([]);
    expect(teams[nationalTeam.id].overall).toBe(80);
  });

  it("generates nationality-matched free agents when a position pool is short", async () => {
    const nationalTeam = createTeam("france", "national");
    const teams = { [nationalTeam.id]: nationalTeam };
    const players: Record<string, Player> = {};

    await populateNationalTeams({
      teams,
      players,
      modality: "masculine",
      userTeamId: nationalTeam.id,
      preference: "automatic",
      startDate: "2026-01-01",
    });

    const roster = teams[nationalTeam.id].squad.playerIds.map(
      (playerId) => players[playerId],
    );
    expect(roster).toHaveLength(MAX_NATIONAL_TEAM_SQUAD_SIZE);
    expect(
      roster.every(
        (player) =>
          player.nationality === "FR" &&
          player.currentTeamId === null &&
          player.contract === null,
      ),
    ).toBe(true);
  });

  it("generates match events for a seven-player side with a goalkeeper", async () => {
    const nationalTeam = createTeam("france", "national");
    const teams = { [nationalTeam.id]: nationalTeam };
    const players: Record<string, Player> = {};

    await populateNationalTeams({
      teams,
      players,
      modality: "masculine",
      userTeamId: nationalTeam.id,
      preference: "automatic",
      startDate: "2026-01-01",
    });

    const populatedTeam = teams[nationalTeam.id];
    const goalkeeperId = populatedTeam.squad.playerIds.find(
      (playerId) => players[playerId].position === "GK",
    );
    const fieldPlayerIds = populatedTeam.squad.playerIds
      .filter((playerId) => players[playerId].position !== "GK")
      .slice(0, 6);
    if (!goalkeeperId) throw new Error("Generated roster has no goalkeeper.");
    const shortRosterTeam = {
      ...populatedTeam,
      squad: {
        ...populatedTeam.squad,
        starterIds: [goalkeeperId, ...fieldPlayerIds],
      },
    };

    expect(() =>
      generateEvents({
        homeTeam: shortRosterTeam,
        awayTeam: shortRosterTeam,
        possession: { home: 0.5, away: 0.5 },
        playersMap: players,
      }),
    ).not.toThrow();
  });
});
