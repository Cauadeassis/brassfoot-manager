import { applyMatchEventEffects } from "../../../gameEngine/match/events/effects";
import { presentMatchEvent } from "../../../gameEngine/match/events/manager";
import {
  EventLog,
  MatchEvent,
  MatchState,
  Shot,
  ShotMatchEvent,
  SetPieceOutcome,
} from "../../../types/match";
import { Player } from "../../../types/player";

const committed = { id: "committed", name: "Player Committed" } as Player;
const suffered = { id: "suffered", name: "Player Suffered" } as Player;
const shooter = { id: "shooter", name: "Shooter" } as Player;
const assistant = { id: "assistant", name: "Assistant" } as Player;
const goalkeeper = { id: "goalkeeper", name: "Goalkeeper" } as Player;

const createMatchState = (): MatchState => ({
  statistics: {
    shots: { home: 0, away: 0 },
    goals: { home: 0, away: 0 },
    possession: { home: 0.5, away: 0.5 },
    currentMinute: 0,
  },
  events: [],
});

const createShotEvent = (shot: Shot): ShotMatchEvent => ({
  minute: 37,
  type: "shot",
  shot,
  side: "home",
  shield: "home-shield",
  shooter,
  assistant,
  goalkeeper,
});

const createPenaltyEvent = (
  outcome: Exclude<SetPieceOutcome, "blocked">,
  card: "yellow" | "red" | null = null,
): Extract<MatchEvent, { type: "foul" }> => ({
  minute: 37,
  type: "foul",
  side: "home",
  shield: "home-shield",
  foul: {
    playerSuffered: suffered,
    playerCommitted: committed,
    distanceFromGoal: 12,
    setPiece: "penalty",
    outcome,
    nature: "intentional",
    intensity: "hard",
    card,
    injury: null,
  },
});

const present = (event: MatchEvent) =>
  presentMatchEvent(event, {
    homeShield: "home-shield",
    awayShield: "away-shield",
    random: () => 0,
  });

const getMessageText = (message: EventLog) =>
  message.text.map((segment) => segment.text).join("");

describe("match event presentation and effects", () => {
  it("applies shot scoring separately from creating its message", () => {
    const state = createMatchState();
    const event = createShotEvent({ type: "open_play", result: "goal" });

    applyMatchEventEffects(event, state);
    const [log] = present(event);

    expect(state.statistics.shots).toEqual({ home: 1, away: 0 });
    expect(state.statistics.goals).toEqual({ home: 1, away: 0 });
    expect(log).toMatchObject({
      minute: 37,
      shield: "home-shield",
      icon: "⚽",
    });
    expect(getMessageText(log)).toContain("Shooter");
    expect(log.text.some((segment) => segment.emphasized)).toBe(true);
    expect(getMessageText(log)).not.toContain("<strong>");
  });

  it("presents a saved open-play shot as a corner", () => {
    const [log] = present(
      createShotEvent({ type: "open_play", result: "corner" }),
    );

    expect(log.icon).toBe("🧤");
    expect(getMessageText(log)).toContain("escanteio");
  });

  it("presents events in English when the locale is English", () => {
    const [log] = presentMatchEvent(
      createShotEvent({ type: "open_play", result: "goal" }),
      { locale: "en", random: () => 0 },
    );

    expect(getMessageText(log)).toBe("Shooter rolls the ball into the net.");
  });

  it("presents a corner goal with both attacking players", () => {
    const event = createShotEvent({ type: "corner", result: "goal" });
    const [log] = present(event);

    expect(getMessageText(log)).toContain("Assistant");
    expect(getMessageText(log)).toContain("Shooter");
  });

  it("presents a blocked free kick as a barrier block", () => {
    const [log] = present(
      createShotEvent({ type: "free_kick", result: "blocked" }),
    );

    expect(log.icon).toBe("🧱");
    expect(getMessageText(log)).toContain("barreira");
  });

  it("projects a foul and its card into ordered, structured messages", () => {
    const event = createPenaltyEvent("goal", "red");
    const state = createMatchState();

    applyMatchEventEffects(event, state);
    const logs = present(event);

    expect(state.statistics.shots.home).toBe(1);
    expect(state.statistics.goals.home).toBe(1);
    expect(logs).toHaveLength(3);
    expect(getMessageText(logs[0])).toContain("Player Committed");
    expect(getMessageText(logs[0])).toContain("Player Suffered");
    expect(logs[1]).toMatchObject({ icon: "🟥", shield: "away-shield" });
    expect(getMessageText(logs[1])).toContain("Player Committed");
    expect(getMessageText(logs[2])).toContain("converte");
  });

  it.each([
    ["yellow", "🟨", "amarelo"],
    ["red", "🟥", /fora|vermelho|expuls/],
  ] as const)("presents a %s card for the named player", (card, icon, text) => {
    const event: MatchEvent = {
      minute: 37,
      type: "card",
      card,
      player: committed,
      side: "away",
      shield: "away-shield",
    };
    const [log] = present(event);

    expect(log.icon).toBe(icon);
    if (text instanceof RegExp) {
      expect(getMessageText(log).toLowerCase()).toMatch(text);
    } else {
      expect(getMessageText(log).toLowerCase()).toContain(text);
    }
    expect(getMessageText(log)).toContain("Player Committed");
  });

  it("presents both sides of a substitution", () => {
    const event: MatchEvent = {
      minute: 70,
      type: "substitution",
      playerOut: suffered,
      playerIn: committed,
      side: "home",
      shield: "home-shield",
    };
    const [log] = present(event);

    expect(getMessageText(log)).toContain("Player Suffered");
    expect(getMessageText(log)).toContain("Player Committed");
  });
});
