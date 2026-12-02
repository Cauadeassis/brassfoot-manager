import { createFoulEvent as buildFoulEvent } from "../../../gameEngine/match/events/generator";
import { applyMatchEventEffects } from "../../../gameEngine/match/events/effects";
import { presentMatchEvent } from "../../../gameEngine/match/events/manager";
import { simulateSetPieceShot } from "../../../gameEngine/match/simulator";
import {
  EventLog,
  FoulIncident,
  MatchEvent,
  MatchState,
  SetPieceOutcome,
} from "../../../types/match";
import { Player } from "../../../types/player";
import { Team } from "../../../types/team";

const suffered = { id: "suffered", name: "Player Suffered" } as Player;
const committed = { id: "committed", name: "Player Committed" } as Player;
const homeTeam = { shield: "home-shield" } as Team;
const awayTeam = { shield: "away-shield" } as Team;
const goalkeeper = {
  id: "goalkeeper",
  name: "Goalkeeper",
  currentSkills: { shooting: 50, vision: 50, physical: 50, reflexes: 50 },
} as Player;

const createFoulIncident = (
  setPiece: "penalty" | "free_kick",
): FoulIncident => ({
  playerSuffered: suffered,
  playerCommitted: committed,
  distanceFromGoal: setPiece === "penalty" ? 12 : 25,
  setPiece,
  nature: "intentional",
  intensity: "hard",
  card: null,
  injury: null,
});

const createDomainFoulEvent = (
  setPiece: "penalty" | "free_kick",
  outcome: SetPieceOutcome,
  card: "yellow" | "red" | null = null,
  fouledTeamIsHome = true,
) =>
  buildFoulEvent({
    foul: { ...createFoulIncident(setPiece), card },
    outcome,
    minute: 37,
    fouledTeamIsHome,
    homeTeam,
    awayTeam,
    goalkeeper,
  });

const createMatchState = (): MatchState => ({
  statistics: {
    shots: { home: 0, away: 0 },
    goals: { home: 0, away: 0 },
    possession: { home: 0.5, away: 0.5 },
    currentMinute: 37,
  },
  events: [],
});

const getMessageText = (log: EventLog) =>
  log.text.map((segment) => segment.text).join("");

const projectEvent = (event: MatchEvent, state: MatchState) => {
  applyMatchEventEffects(event, state);
  return presentMatchEvent(event, {
    homeShield: homeTeam.shield,
    awayShield: awayTeam.shield,
    random: () => 0,
  });
};

describe("Foul event model and presentation", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["penalty", "red"],
    ["penalty", "yellow"],
    ["free_kick", "red"],
    ["free_kick", "yellow"],
    ["free_kick", null],
  ] as const)(
    "keeps a %s foul and its card in one domain event",
    (setPiece, card) => {
      const event = createDomainFoulEvent(
        setPiece,
        setPiece === "penalty" ? "goal" : "blocked",
        card,
      );

      expect(event.type).toBe("foul");
      if (event.type === "foul") {
        expect(event.foul).toMatchObject({
          setPiece,
          outcome: setPiece === "penalty" ? "goal" : "blocked",
          card,
          playerCommitted: committed,
          playerSuffered: suffered,
        });
      }
    },
  );

  it("rejects a blocked penalty during event creation", () => {
    expect(() => createDomainFoulEvent("penalty", "blocked")).toThrow(
      "A penalty cannot be blocked by a wall.",
    );
  });

  it.each([
    ["free_kick", [0.95], "missed"],
    ["free_kick", [0.1, 0.1], "blocked"],
    ["free_kick", [0.1, 0.9, 0.99], "saved"],
    ["free_kick", [0.1, 0.9, 0], "goal"],
    ["penalty", [0.95], "missed"],
    ["penalty", [0.1, 0.99], "saved"],
    ["penalty", [0.1, 0.1], "goal"],
  ] as const)(
    "simulates a %s outcome as %s",
    (setPiece, randomValues, expected) => {
      const random = jest.spyOn(Math, "random");
      randomValues.forEach((value) => random.mockReturnValueOnce(value));

      const shooter = {
        id: "shooter",
        currentSkills: {
          shooting: 100,
          vision: 100,
          physical: 50,
          dribbling: 50,
        },
      } as Player;
      const outcome = simulateSetPieceShot({
        shooter,
        goalkeeper,
        setPiece,
        distanceFromGoal: 20,
      });

      expect(outcome).toBe(expected);
    },
  );

  it.each([
    ["penalty", "missed", "erra o pênalti"],
    ["penalty", "saved", "defende o pênalti"],
    ["penalty", "goal", "converte o pênalti em gol"],
    ["free_kick", "missed", "erra totalmente o tiro livre"],
    ["free_kick", "blocked", "bate na barreira"],
    ["free_kick", "saved", "defende o tiro livre"],
    ["free_kick", "goal", "marca de tiro livre"],
  ] as const)(
    "projects the %s %s outcome to a message",
    (setPiece, outcome, text) => {
      jest.spyOn(Math, "random").mockReturnValue(0);
      const event = createDomainFoulEvent(setPiece, outcome);
      const state = createMatchState();

      const logs = projectEvent(event, state);

      expect(logs).toHaveLength(2);
      expect(getMessageText(logs[0])).toBe(
        `Player Committed faz falta em Player Suffered. ${setPiece === "penalty" ? "Pênalti!" : "Tiro livre!"}`,
      );
      expect(getMessageText(logs[1]).toLowerCase()).toContain(text);
      expect(logs[0].text.filter((segment) => segment.emphasized)).toHaveLength(
        2,
      );
      expect(state.statistics.shots.home).toBe(1);
      expect(state.statistics.goals.home).toBe(outcome === "goal" ? 1 : 0);
    },
  );

  it("projects a card between the foul and outcome messages", () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    const logs = projectEvent(
      createDomainFoulEvent("penalty", "goal", "red"),
      createMatchState(),
    );

    expect(logs).toHaveLength(3);
    expect(getMessageText(logs[0])).toContain("faz falta");
    expect(logs[1]).toMatchObject({ icon: "🟥", shield: awayTeam.shield });
    expect(getMessageText(logs[1])).toContain(committed.name);
    expect(getMessageText(logs[2])).toContain("converte");
  });

  it("uses the committed team's shield on the card message", () => {
    const logs = projectEvent(
      createDomainFoulEvent("free_kick", "missed", "yellow", false),
      createMatchState(),
    );

    expect(logs[1].shield).toBe(homeTeam.shield);
  });
});
