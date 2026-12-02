import { getGoalkeeper, getSquad, getStarters } from "../../../gameEngine/team";
import { simulateFoul } from "../../../gameEngine/match/fouls";
import { generateEvents } from "../../../gameEngine/match/events/generator";
import { simulateOpportunities } from "../../../gameEngine/match/orchestrator";
import { Player } from "../../../types/player";
import { Team } from "../../../types/team";

jest.mock("../../../gameEngine/match/orchestrator", () => ({
  simulateOpportunities: jest.fn(),
}));

jest.mock("../../../gameEngine/match/fouls", () => ({
  simulateFoul: jest.fn(),
}));

jest.mock("../../../gameEngine/team", () => ({
  getGoalkeeper: jest.fn(),
  getSquad: jest.fn(),
  getStarters: jest.fn(),
}));

const homeStarter = { id: "home-starter", name: "Home Starter" } as Player;
const homeSubstitute = {
  id: "home-substitute",
  name: "Home Substitute",
} as Player;
const awayStarter = { id: "away-starter", name: "Away Starter" } as Player;
const awaySubstitute = {
  id: "away-substitute",
  name: "Away Substitute",
} as Player;
const goalkeeper = { id: "goalkeeper", name: "Goalkeeper" } as Player;

const createTeam = (id: string, starter: Player, substitute: Player): Team =>
  ({
    id,
    name: id,
    shield: `${id}-shield`,
    squad: {
      starterIds: [starter.id],
      playerIds: [starter.id, substitute.id],
    },
    tactics: {
      formation: "4-4-2",
      style: "balanced",
      takers: {},
    },
  }) as Team;

describe("match event generation", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("generates typed shot outcomes and substitutions with both players", () => {
    const homeTeam = createTeam("home", homeStarter, homeSubstitute);
    const awayTeam = createTeam("away", awayStarter, awaySubstitute);
    const randomValues = [
      0.1, // base shot minute
      0.99, // no penalty
      0.2,
      0.3, // free-kick minutes
      0.1,
      0.6, // fouled sides
      0.1,
      0.99,
      0.99, // home substitution schedule
      0,
      0,
      0.5, // outgoing player, incoming player, minute
      0.99,
      0.99,
      0.99, // away substitution schedule
    ];
    jest
      .spyOn(Math, "random")
      .mockImplementation(() => randomValues.shift() ?? 0.99);

    (simulateOpportunities as jest.Mock).mockReturnValue({
      homeShotLogs: [
        {
          type: "open_play",
          result: "goal",
          shooter: homeStarter,
          goalkeeper,
        },
        {
          type: "corner",
          result: "missed",
          shooter: homeStarter,
          assistant: homeSubstitute,
          goalkeeper,
        },
      ],
      awayShotLogs: [],
    });
    (simulateFoul as jest.Mock).mockReturnValue(null);
    (getGoalkeeper as jest.Mock).mockReturnValue(goalkeeper);
    (getStarters as jest.Mock).mockImplementation(({ team }) =>
      team.id === homeTeam.id ? [homeStarter] : [awayStarter],
    );
    (getSquad as jest.Mock).mockImplementation(({ team }) =>
      team.id === homeTeam.id
        ? [homeStarter, homeSubstitute]
        : [awayStarter, awaySubstitute],
    );

    const events = generateEvents({
      homeTeam,
      awayTeam,
      possession: { home: 0.5, away: 0.5 },
      playersMap: {},
    });

    const shotEvents = events.filter((event) => event.type === "shot");
    expect(shotEvents).toHaveLength(2);
    expect(shotEvents[0]).toMatchObject({
      type: "shot",
      shot: { type: "open_play", result: "goal" },
      minute: 9,
    });
    expect(shotEvents[1]).toMatchObject({
      type: "shot",
      shot: { type: "corner", result: "missed" },
      minute: 9,
    });

    const substitution = events.find((event) => event.type === "substitution");
    expect(substitution).toMatchObject({
      type: "substitution",
      playerOut: homeStarter,
      playerIn: homeSubstitute,
      minute: 62,
    });
  });
});
