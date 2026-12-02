import {
  processMatchResults,
  progressPlayerInjuries,
} from "../../gameEngine/match/progression";
import { getAggregateScore } from "../../gameEngine/match/aggregate";
import { GameState } from "../../types/state";
import { Match } from "../../types/match";
import { Player } from "../../types/player";

const createMatch = (
  id: string,
  round: number,
  date: string,
  homeTeamId: string,
  awayTeamId: string,
): Match => ({
  id,
  competitionId: "BR_cup",
  round,
  date,
  homeTeamId,
  awayTeamId,
  simulated: false,
  accelerated: false,
  goals: { home: 0, away: 0 },
});

const createGameState = (matches: Match[]): GameState => ({
  currentDate: "2026-01-01",
  modality: "masculine",
  season: 2026,
  status: "IDLE",
  userTeamId: null,
  teams: {},
  players: {},
  payrollSalaryDays: {},
  competitions: [
    { id: "BR_cup", matches: [matches], standings: [], stats: [] },
  ],
  calendar: matches.map((match) => ({
    date: match.date,
    matches: [match],
    events: [],
  })),
  notifications: [],
  results: [],
});

describe("Cup progression", () => {
  it("shows the aggregate score for a two-legged tie", () => {
    const firstLeg = createMatch("first", 1, "2026-01-01", "Real", "Barca");
    firstLeg.goals = { home: 3, away: 0 };
    const secondLeg = createMatch("second", 2, "2026-01-08", "Barca", "Real");
    secondLeg.goals = { home: 1, away: 0 };

    expect(
      getAggregateScore({
        match: secondLeg,
        competitionMatches: [firstLeg, secondLeg],
      }),
    ).toEqual({ home: 1, away: 3 });
  });

  it("creates the next knockout round after a two-legged round", () => {
    const matches = [
      createMatch("first-a", 1, "2026-01-01", "A", "B"),
      createMatch("first-b", 1, "2026-01-01", "C", "D"),
      createMatch("return-a", 2, "2026-01-03", "B", "A"),
      createMatch("return-b", 2, "2026-01-03", "D", "C"),
    ];
    const gameState = createGameState(matches);

    processMatchResults({
      gameState,
      payload: { matchId: "first-a", homeGoals: 2, awayGoals: 0, events: [] },
    });
    processMatchResults({
      gameState,
      payload: { matchId: "first-b", homeGoals: 0, awayGoals: 1, events: [] },
    });
    processMatchResults({
      gameState,
      payload: { matchId: "return-a", homeGoals: 1, awayGoals: 0, events: [] },
    });
    processMatchResults({
      gameState,
      payload: { matchId: "return-b", homeGoals: 0, awayGoals: 0, events: [] },
    });

    const nextRound = gameState.calendar
      .flatMap((day) => day.matches)
      .filter((match) => match.round === 3);

    expect(nextRound).toHaveLength(1);
    expect(nextRound[0]).toMatchObject({
      homeTeamId: "A",
      awayTeamId: "D",
      date: "2026-01-04",
      simulated: false,
    });
    expect(
      gameState.calendar
        .flatMap((day) => day.matches)
        .some((match) => match.round === 4),
    ).toBe(true);
  });
});

describe("League match results", () => {
  it("updates standings, player histories, results, and day status", () => {
    const match = createMatch("league-match", 1, "2026-01-01", "home", "away");
    match.competitionId = "BR_league";
    const gameState = createGameState([match]);
    gameState.status = "MATCH_DAY";
    gameState.teams = {
      home: {
        id: "home",
        history: {},
        squad: { starterIds: ["scorer", "assistant"] },
      },
      away: {
        id: "away",
        history: {},
        squad: { starterIds: ["goalkeeper"] },
      },
    } as any;
    gameState.players = {
      scorer: {
        id: "scorer",
        position: "CA",
        history: {},
        currentSkills: {
          physical: 50,
          shooting: 50,
          vision: 50,
          dribbling: 50,
        },
      },
      assistant: {
        id: "assistant",
        position: "MA",
        history: {},
        currentSkills: {
          physical: 50,
          shooting: 50,
          vision: 50,
          dribbling: 50,
        },
      },
      goalkeeper: {
        id: "goalkeeper",
        position: "GK",
        history: {},
        currentSkills: { physical: 50, shooting: 50, vision: 50, reflexes: 50 },
      },
      substitute: {
        id: "substitute",
        position: "ME",
        history: {},
        currentSkills: {
          physical: 50,
          shooting: 50,
          vision: 50,
          dribbling: 50,
        },
      },
    } as any;
    gameState.competitions = [
      {
        id: "BR_league",
        matches: [[match]],
        standings: [
          {
            teamId: "home",
            points: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            matchesPlayed: 0,
          },
          {
            teamId: "away",
            points: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            matchesPlayed: 0,
          },
        ],
        stats: [],
      },
    ];

    processMatchResults({
      gameState,
      payload: {
        matchId: match.id,
        homeGoals: 1,
        awayGoals: 0,
        events: [
          {
            minute: 10,
            type: "shot",
            shot: { type: "open_play", result: "defended" },
            side: "away",
            shield: "away-shield",
            shooter: { id: "scorer" },
            goalkeeper: { id: "goalkeeper" },
          },
          {
            minute: 20,
            type: "shot",
            shot: { type: "open_play", result: "goal" },
            side: "home",
            shield: "home-shield",
            shooter: { id: "scorer" },
            assistant: { id: "assistant" },
          },
          {
            minute: 50,
            type: "card",
            card: "yellow",
            side: "home",
            shield: "home-shield",
            player: { id: "assistant" },
          },
          {
            minute: 64,
            type: "card",
            card: "red",
            side: "away",
            shield: "away-shield",
            player: { id: "goalkeeper" },
          },
          {
            minute: 72,
            type: "foul",
            side: "away",
            shield: "away-shield",
            foul: {
              playerSuffered: { id: "assistant" },
              playerCommitted: { id: "goalkeeper" },
              distanceFromGoal: 24,
              setPiece: "free_kick",
              outcome: "missed",
              nature: "intentional",
              intensity: "hard",
              card: null,
              injury: {
                severity: "medium",
                remainingWeeks: 3,
                temporaryPhysicalPenalty: 5,
                permanentPhysicalPenalty: 0,
              },
            },
          },
          {
            minute: 80,
            type: "substitution",
            side: "home",
            shield: "home-shield",
            playerOut: { id: "assistant" },
            playerIn: { id: "substitute" },
          },
        ] as any,
      },
    });

    expect(gameState.competitions[0].standings).toEqual([
      {
        teamId: "home",
        points: 3,
        wins: 1,
        draws: 0,
        losses: 0,
        goalsFor: 1,
        goalsAgainst: 0,
        matchesPlayed: 1,
      },
      {
        teamId: "away",
        points: 0,
        wins: 0,
        draws: 0,
        losses: 1,
        goalsFor: 0,
        goalsAgainst: 1,
        matchesPlayed: 1,
      },
    ]);
    expect(gameState.players.scorer.history["2026_BR_league"]).toMatchObject({
      goals: 1,
      matchesPlayed: 1,
    });
    expect(gameState.players.assistant.history["2026_BR_league"]).toMatchObject(
      {
        assists: 1,
        yellowCards: 1,
        matchesPlayed: 1,
      },
    );
    expect(
      gameState.players.goalkeeper.history["2026_BR_league"],
    ).toMatchObject({ redCards: 1, defenses: 1 });
    expect(
      gameState.players.substitute.history["2026_BR_league"].matchesPlayed,
    ).toBe(1);
    expect(gameState.players.assistant.injury).toEqual({
      severity: "medium",
      remainingWeeks: 3,
      temporaryPhysicalPenalty: 5,
      permanentPhysicalPenalty: 0,
    });
    expect(gameState.players.assistant.currentSkills.physical).toBe(45);
    expect(gameState.results).toHaveLength(1);
    expect(gameState.status).toBe("IDLE");
  });
});

describe("Injury progression", () => {
  it("reduces injury duration daily and clears injuries after their final week", () => {
    const injuredPlayer = {
      id: "injured",
      position: "CA",
      age: 24,
      currentSkills: {
        shooting: 50,
        vision: 50,
        physical: 48,
        dribbling: 50,
      },
      overall: 50,
      value: 1000,
      injury: {
        severity: "short",
        remainingWeeks: 1,
        temporaryPhysicalPenalty: 2,
        permanentPhysicalPenalty: 0,
      },
    } as Player;
    const players = { injured: injuredPlayer };

    progressPlayerInjuries(players);
    expect(players.injured.injury?.remainingWeeks).toBeCloseTo(6 / 7);

    for (let day = 0; day < 6; day++) {
      progressPlayerInjuries(players);
    }

    expect(players.injured.injury).toBeNull();
    expect(players.injured.currentSkills.physical).toBe(50);
  });
});
