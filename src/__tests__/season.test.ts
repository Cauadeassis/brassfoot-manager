import generateSeason from "../gameEngine/generators/season";
import { getStandings } from "../gameEngine/managers/standings";
import { advanceSeason, isSeasonComplete } from "../gameEngine/season";
import { CompetitionId, CompetitionState } from "../types/competition";
import { Player } from "../types/player";
import { GameState } from "../types/state";
import { Team } from "../types/team";

jest.mock("../gameEngine/generators/season", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("../gameEngine/managers/standings", () => ({
  getStandings: jest.fn(),
}));

const createTeam = (id: string, division: "A" | "B"): Team =>
  ({
    id,
    nationality: "BR",
    type: "club",
    division,
    trophies: {},
  }) as Team;

const createCompetition = (
  id: CompetitionId,
  matches: CompetitionState["matches"][number],
  standings: CompetitionState["standings"] = [],
): CompetitionState => ({
  id,
  matches: [matches],
  standings,
  stats: [],
});

const createState = (
  teams: Record<string, Team>,
  matchesSimulated = true,
  competitions: CompetitionState[] = [],
  calendarMatches?: GameState["calendar"][number]["matches"],
  players: Record<string, Player> = {},
): GameState =>
  ({
    currentDate: "2027-01-01",
    season: 2026,
    status: "IDLE",
    userTeamId: null,
    teams,
    players,
    payrollSalaryDays: {},
    competitions,
    calendar: [
      {
        date: "2026-12-20",
        matches: calendarMatches ?? [
          {
            id: "old-match",
            date: "2026-12-20",
            simulated: matchesSimulated,
          } as GameState["calendar"][number]["matches"][number],
        ],
      },
    ],
    notifications: [],
    results: [],
  }) as unknown as GameState;

describe("season advancement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (generateSeason as jest.Mock).mockReturnValue({
      calendar: [{ date: "2027-01-01", matches: [], events: [] }],
      competitions: [],
    });
  });

  it("detects a completed season", () => {
    expect(isSeasonComplete(createState({}))).toBe(true);
  });

  it("does not advance with unsimulated matches", () => {
    const state = createState({}, false);

    expect(advanceSeason(state)).toBe(false);
    expect(state.season).toBe(2026);
  });

  it("generates the next season and is idempotent", () => {
    const teamA = createTeam("team-a", "A");
    const teamB = createTeam("team-b", "B");
    (getStandings as jest.Mock).mockImplementation(
      ({ competitionId }: { competitionId: string }) =>
        competitionId.endsWith("_league_A") ? [teamA] : [teamB],
    );
    const state = createState({ [teamA.id]: teamA, [teamB.id]: teamB });

    expect(advanceSeason(state)).toBe(true);
    expect(state.season).toBe(2027);
    expect(state.currentDate).toBe("2027-01-01");
    expect(state.results).toEqual([]);
    expect(state.calendar).toEqual([
      { date: "2027-01-01", matches: [], events: [] },
    ]);
    expect(advanceSeason(state)).toBe(false);
  });

  it("promotes and relegates the existing 4-team slots", () => {
    const relegated = Array.from({ length: 4 }, (_, index) =>
      createTeam(`a-${index}`, "A"),
    );
    const promoted = Array.from({ length: 4 }, (_, index) =>
      createTeam(`b-${index}`, "B"),
    );
    const teams = Object.fromEntries(
      [...relegated, ...promoted].map((team) => [team.id, team]),
    );
    (getStandings as jest.Mock).mockImplementation(
      ({ competitionId }: { competitionId: string }) =>
        competitionId.endsWith("_league_A") ? relegated : promoted,
    );
    const state = createState(teams, true, [
      createCompetition("BR_league_A", []),
      createCompetition("BR_league_B", []),
    ]);

    advanceSeason(state);

    relegated.forEach((team) => expect(team.division).toBe("B"));
    promoted.forEach((team) => expect(team.division).toBe("A"));
  });

  it("awards league trophies, archives player stats and preserves season history", () => {
    const champion = createTeam("champion", "A");
    const opponent = createTeam("opponent", "A");
    const player = {
      id: "scorer",
      trophies: {},
      history: {
        "2026_BR_league_A": {
          role: "attacker",
          teamId: champion.id,
          season: 2026,
          competitionId: "BR_league_A" as const,
          matchesPlayed: 2,
          goals: 3,
          assists: 1,
        },
      },
    } as unknown as Player;
    const match = {
      id: "league-match",
      competitionId: "BR_league_A" as const,
      round: 1,
      homeTeamId: champion.id,
      awayTeamId: opponent.id,
      date: "2026-12-20",
      simulated: true,
      accelerated: false,
      goals: { home: 3, away: 0 },
    };
    const competition = createCompetition(
      "BR_league_A",
      [match],
      [
        {
          teamId: champion.id,
          points: 3,
          wins: 1,
          draws: 0,
          losses: 0,
          goalsFor: 3,
          goalsAgainst: 0,
          matchesPlayed: 1,
        },
        {
          teamId: opponent.id,
          points: 0,
          wins: 0,
          draws: 0,
          losses: 1,
          goalsFor: 0,
          goalsAgainst: 3,
          matchesPlayed: 1,
        },
      ],
    );
    const state = createState(
      { [champion.id]: champion, [opponent.id]: opponent },
      true,
      [competition],
      [match],
      { [player.id]: player },
    );

    advanceSeason(state);

    expect(champion.trophies.BR_league_A).toEqual([2026]);
    expect(player.trophies.BR_league_A).toEqual([2026]);
    expect(state.competitionHistory?.[2026][0].stats).toEqual([
      {
        playerId: player.id,
        teamId: champion.id,
        goals: 3,
        assists: 1,
      },
    ]);
    expect(state.competitionHistory?.[2026][0].matches[0][0]).toMatchObject({
      id: match.id,
      simulated: true,
      goals: { home: 3, away: 0 },
    });
  });

  it("awards a cup trophy to the winner of the final", () => {
    const champion = createTeam("cup-champion", "A");
    const runnerUp = createTeam("cup-runner-up", "A");
    const final = {
      id: "cup-final",
      competitionId: "BR_cup" as const,
      round: 1,
      homeTeamId: champion.id,
      awayTeamId: runnerUp.id,
      date: "2026-12-20",
      simulated: true,
      accelerated: false,
      goals: { home: 2, away: 1 },
    };
    const cup = createCompetition("BR_cup", [final]);
    const state = createState(
      { [champion.id]: champion, [runnerUp.id]: runnerUp },
      true,
      [cup],
      [final],
    );

    advanceSeason(state);

    expect(champion.trophies.BR_cup).toEqual([2026]);
    expect(runnerUp.trophies.BR_cup).toBeUndefined();
  });

  it("uses the aggregate score to decide a two-legged cup final", () => {
    const champion = createTeam("aggregate-champion", "A");
    const runnerUp = createTeam("aggregate-runner-up", "A");
    const firstLeg = {
      id: "cup-final-first-leg",
      competitionId: "BR_cup" as const,
      round: 3,
      homeTeamId: champion.id,
      awayTeamId: runnerUp.id,
      date: "2026-12-18",
      simulated: true,
      accelerated: false,
      goals: { home: 1, away: 0 },
    };
    const returnLeg = {
      id: "cup-final-return-leg",
      competitionId: "BR_cup" as const,
      round: 4,
      homeTeamId: runnerUp.id,
      awayTeamId: champion.id,
      date: "2026-12-20",
      simulated: true,
      accelerated: false,
      goals: { home: 2, away: 2 },
    };
    const cup = createCompetition("BR_cup", [firstLeg, returnLeg]);
    const state = createState(
      { [champion.id]: champion, [runnerUp.id]: runnerUp },
      true,
      [cup],
      [firstLeg, returnLeg],
    );

    advanceSeason(state);

    expect(champion.trophies.BR_cup).toEqual([2026]);
    expect(runnerUp.trophies.BR_cup).toBeUndefined();
  });
});
