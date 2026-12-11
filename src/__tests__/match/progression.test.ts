import {
  processMatchResults,
  progressPlayerInjuries,
} from "../../gameEngine/match/progression";
import {
  getAggregateScore,
  getKnockoutWinnerId,
  getPenaltyShootoutScore,
} from "../../gameEngine/match/aggregate";
import * as MatchSimulator from "../../gameEngine/match/simulator";
import { GameState } from "../../types/state";
import { Match, MatchEvent } from "../../types/match";
import { Player } from "../../types/player";
import { Team } from "../../types/team";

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
  careerId: "career-1",
  playTimeSeconds: 0,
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

const createProgressionTeam = (
  id: string,
  playerIds: string[] = [],
  starterIds: string[] = playerIds,
): Team => ({
  id,
  name: id,
  type: "club",
  nationality: "BR",
  shield: "",
  division: "A",
  description: "",
  overall: 50,
  rankingScore: 50,
  money: 0,
  uniformDesign: {
    design: "monoColor",
    colors: { primary: "#000000", number: "#ffffff" },
  },
  squad: { playerIds, starterIds, playerShirts: {} },
  history: {},
  trophies: {},
  tactics: {
    formation: "4-4-2",
    style: "balanced",
    captainId: null,
    takers: { penalty: null, freeKick: null, corner: null },
  },
});

const createProgressionPlayer = (
  id: string,
  position: Player["position"],
  currentTeamId: string,
): Player => {
  const fieldPlayerSkills = {
    physical: 50,
    shooting: 50,
    vision: 50,
    dribbling: 50,
  };
  const currentSkills =
    position === "GK"
      ? {
          physical: 50,
          shooting: 50,
          vision: 50,
          reflexes: 50,
        }
      : fieldPlayerSkills;

  return {
    id,
    name: id,
    currentTeamId,
    position,
    age: 25,
    nationality: "BR",
    overall: 50,
    currentSkills,
    potentialSkills: currentSkills,
    value: 1000,
    contract: null,
    stamina: 100,
    history: {},
    trophies: {},
    injury: null,
  };
};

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

  it("shows the return-leg penalties from either leg's team perspective", () => {
    const firstLeg = createMatch("first", 1, "2026-01-01", "A", "B");
    firstLeg.goals = { home: 2, away: 0 };
    const returnLeg = createMatch("return", 2, "2026-01-08", "B", "A");
    returnLeg.goals = { home: 3, away: 1 };
    returnLeg.penaltyShootout = { home: 4, away: 5 };
    const competitionMatches = [firstLeg, returnLeg];

    expect(
      getPenaltyShootoutScore({ match: firstLeg, competitionMatches }),
    ).toEqual({ home: 5, away: 4 });
    expect(getKnockoutWinnerId({ match: firstLeg, competitionMatches })).toBe(
      "A",
    );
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

  it("records penalties for a tied single-game cup match", () => {
    const match = createMatch("supercup-final", 1, "2026-01-01", "A", "B");
    match.competitionId = "BR_supercup";
    const gameState = createGameState([match]);
    gameState.competitions[0].id = "BR_supercup";
    gameState.teams = {
      A: createProgressionTeam("A"),
      B: createProgressionTeam("B"),
    };
    const shootoutSpy = jest
      .spyOn(MatchSimulator, "simulatePenaltyShootout")
      .mockReturnValue({ home: 5, away: 4 });

    try {
      processMatchResults({
        gameState,
        payload: {
          matchId: "supercup-final",
          homeGoals: 1,
          awayGoals: 1,
          events: [],
        },
      });
    } finally {
      shootoutSpy.mockRestore();
    }

    expect(match.penaltyShootout).toEqual({ home: 5, away: 4 });
    expect(gameState.results[0].penaltyShootout).toEqual({
      home: 5,
      away: 4,
    });
  });

  it("uses penalties to advance a tied aggregate when the return leg has a winner", () => {
    const matches = [
      createMatch("first-a", 1, "2026-01-01", "A", "B"),
      createMatch("first-b", 1, "2026-01-01", "C", "D"),
      createMatch("return-a", 2, "2026-01-03", "B", "A"),
      createMatch("return-b", 2, "2026-01-03", "D", "C"),
    ];
    const gameState = createGameState(matches);
    gameState.teams = Object.fromEntries(
      ["A", "B", "C", "D"].map((id) => [id, createProgressionTeam(id)]),
    );
    const shootoutSpy = jest
      .spyOn(MatchSimulator, "simulatePenaltyShootout")
      .mockReturnValue({ home: 4, away: 5 });

    try {
      processMatchResults({
        gameState,
        payload: {
          matchId: "first-a",
          homeGoals: 2,
          awayGoals: 0,
          events: [],
        },
      });
      processMatchResults({
        gameState,
        payload: {
          matchId: "first-b",
          homeGoals: 2,
          awayGoals: 0,
          events: [],
        },
      });
      processMatchResults({
        gameState,
        payload: {
          matchId: "return-a",
          homeGoals: 3,
          awayGoals: 1,
          events: [],
        },
      });
      processMatchResults({
        gameState,
        payload: {
          matchId: "return-b",
          homeGoals: 0,
          awayGoals: 1,
          events: [],
        },
      });
    } finally {
      shootoutSpy.mockRestore();
    }

    const nextRound = gameState.calendar
      .flatMap((day) => day.matches)
      .filter((match) => match.round === 3);

    expect(gameState.results.find(({ id }) => id === "return-a")).toMatchObject(
      {
        goals: { home: 3, away: 1 },
        penaltyShootout: { home: 4, away: 5 },
      },
    );
    expect(nextRound).toHaveLength(1);
    expect(nextRound[0]).toMatchObject({ homeTeamId: "A", awayTeamId: "C" });
  });
});

describe("Mixed competition progression", () => {
  it("creates a knockout bracket after groups and advances it to a final", () => {
    const competitionId = "southAmerican_clubs_competition" as const;
    const groupMatches = [
      {
        ...createMatch("group-a", 1, "2026-01-01", "A1", "A2"),
        competitionId,
        stage: "group" as const,
        groupId: "A",
      },
      {
        ...createMatch("group-b", 1, "2026-01-01", "B1", "B2"),
        competitionId,
        stage: "group" as const,
        groupId: "B",
      },
    ];
    const gameState = createGameState(groupMatches);
    gameState.competitions = [
      {
        id: competitionId,
        matches: [groupMatches],
        stats: [],
        standings: ["A1", "A2", "B1", "B2"].map((teamId, index) => ({
          teamId,
          groupId: index < 2 ? "A" : "B",
          points: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          matchesPlayed: 0,
        })),
      },
    ];
    gameState.calendar.forEach((day) => {
      day.matches.forEach((match) => {
        match.competitionId = competitionId;
      });
    });

    groupMatches.forEach((match) => {
      processMatchResults({
        gameState,
        payload: {
          matchId: match.id,
          homeGoals: 1,
          awayGoals: 0,
          events: [],
        },
      });
    });

    const firstKnockoutMatches = gameState.calendar
      .flatMap((day) => day.matches)
      .filter((match) => match.stage === "knockout" && match.round === 2);
    expect(firstKnockoutMatches).toHaveLength(2);

    const returnMatches = gameState.calendar
      .flatMap((day) => day.matches)
      .filter((match) => match.stage === "knockout" && match.round === 3);
    [...firstKnockoutMatches, ...returnMatches].forEach((match) => {
      processMatchResults({
        gameState,
        payload: {
          matchId: match.id,
          homeGoals: match.round === 2 ? 2 : 0,
          awayGoals: 0,
          events: [],
        },
      });
    });

    const finalMatches = gameState.calendar
      .flatMap((day) => day.matches)
      .filter((match) => match.stage === "knockout" && match.round === 4);
    expect(finalMatches).toHaveLength(1);
    expect(finalMatches[0].isFinal).toBe(true);
    expect(
      gameState.calendar
        .flatMap((day) => day.matches)
        .some((match) => match.stage === "knockout" && match.round === 5),
    ).toBe(false);
    expect(gameState.calendar.flatMap((day) => day.matches)).toHaveLength(7);
  });
});

describe("League match results", () => {
  it("updates standings, player histories, results, and day status", () => {
    const match = createMatch("league-match", 1, "2026-01-01", "home", "away");
    match.competitionId = "BR_league";
    const gameState = createGameState([match]);
    gameState.status = "MATCH_DAY";
    gameState.teams = {
      home: createProgressionTeam(
        "home",
        ["scorer", "assistant", "substitute"],
        ["scorer", "assistant"],
      ),
      away: createProgressionTeam("away", ["goalkeeper"], ["goalkeeper"]),
    };
    gameState.players = {
      scorer: createProgressionPlayer("scorer", "CA", "home"),
      assistant: createProgressionPlayer("assistant", "MA", "home"),
      goalkeeper: createProgressionPlayer("goalkeeper", "GK", "away"),
      substitute: createProgressionPlayer("substitute", "ME", "home"),
    };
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

    const events: MatchEvent[] = [
      {
        minute: 10,
        type: "shot",
        shot: { type: "open_play", result: "defended" },
        side: "away",
        shield: "away-shield",
        shooter: gameState.players.scorer,
        goalkeeper: gameState.players.goalkeeper,
      },
      {
        minute: 20,
        type: "shot",
        shot: { type: "open_play", result: "goal" },
        side: "home",
        shield: "home-shield",
        shooter: gameState.players.scorer,
        assistant: gameState.players.assistant,
      },
      {
        minute: 50,
        type: "card",
        card: "yellow",
        side: "home",
        shield: "home-shield",
        player: gameState.players.assistant,
      },
      {
        minute: 64,
        type: "card",
        card: "red",
        side: "away",
        shield: "away-shield",
        player: gameState.players.goalkeeper,
      },
      {
        minute: 72,
        type: "foul",
        side: "away",
        shield: "away-shield",
        foul: {
          playerSuffered: gameState.players.assistant,
          playerCommitted: gameState.players.goalkeeper,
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
        playerOut: gameState.players.assistant,
        playerIn: gameState.players.substitute,
      },
    ];

    processMatchResults({
      gameState,
      payload: {
        matchId: match.id,
        homeGoals: 1,
        awayGoals: 0,
        events,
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
      gameState.players.substitute.history["2026_BR_league"]?.matchesPlayed,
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
