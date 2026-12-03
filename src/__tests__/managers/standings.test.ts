import {
  applyDivisionMovements,
  getStandings,
  getTeamPosition,
} from "../../gameEngine/managers/standings";
import { Competition } from "../../types/competition";
import { Team } from "../../types/team";

const createTeam = ({
  id,
  nationality = "BR",
  division = "A",
  points = 0,
  goalsFor = 0,
  goalsAgainst = 0,
  wins = 0,
  cupPoints = 0,
}: {
  id: string;
  nationality?: string;
  division?: string;
  points?: number;
  goalsFor?: number;
  goalsAgainst?: number;
  wins?: number;
  cupPoints?: number;
}): Team =>
  ({
    id,
    nationality,
    division,
    type: "club",
    history: {
      "2026_BR_league_A": {
        points,
        wins,
        draws: 0,
        losses: 0,
        goalsFor,
        goalsAgainst,
        matchesPlayed: 4,
      },
      "2026_BR_league_B": {
        points,
        wins,
        draws: 0,
        losses: 0,
        goalsFor,
        goalsAgainst,
        matchesPlayed: 4,
      },
      "2026_BR_cup": {
        points: cupPoints,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: cupPoints,
        goalsAgainst: 0,
        matchesPlayed: 4,
      },
    },
  }) as unknown as Team;

describe("league standings", () => {
  it("sorts by points, goal difference, goals scored, then wins", () => {
    const teams = [
      createTeam({
        id: "goal-difference",
        points: 6,
        goalsFor: 8,
        goalsAgainst: 2,
        wins: 2,
      }),
      createTeam({
        id: "points",
        points: 9,
        goalsFor: 2,
        goalsAgainst: 4,
        wins: 3,
      }),
      createTeam({
        id: "wins",
        points: 6,
        goalsFor: 5,
        goalsAgainst: 3,
        wins: 3,
      }),
      createTeam({
        id: "goals-for",
        points: 6,
        goalsFor: 6,
        goalsAgainst: 4,
        wins: 2,
      }),
      createTeam({
        id: "last-tie-break",
        points: 6,
        goalsFor: 5,
        goalsAgainst: 3,
        wins: 2,
      }),
      createTeam({
        id: "other-division",
        division: "B",
        points: 30,
        goalsFor: 50,
        wins: 10,
      }),
      createTeam({
        id: "other-nationality",
        nationality: "AR",
        points: 30,
        goalsFor: 50,
        wins: 10,
      }),
    ];

    expect(
      getStandings({ teams, competitionId: "BR_league_A", season: 2026 }).map(
        (team) => team.id,
      ),
    ).toEqual([
      "points",
      "goal-difference",
      "goals-for",
      "wins",
      "last-tie-break",
    ]);
  });

  it("uses only the selected league statistics, not cup statistics", () => {
    const teams = [
      createTeam({ id: "team-a", points: 6, cupPoints: 12 }),
      createTeam({ id: "team-b", points: 9, cupPoints: 3 }),
    ];

    expect(
      getStandings({ teams, competitionId: "BR_league_A", season: 2026 }).map(
        (team) => team.id,
      ),
    ).toEqual(["team-b", "team-a"]);
  });

  it("returns the team's one-based position, or zero when absent", () => {
    const teams = [
      createTeam({
        id: "goal-difference",
        points: 6,
        goalsFor: 8,
        goalsAgainst: 2,
        wins: 2,
      }),
      createTeam({
        id: "points",
        points: 9,
        goalsFor: 2,
        goalsAgainst: 4,
        wins: 3,
      }),
      createTeam({ id: "other-division", division: "B" }),
    ];

    expect(
      getTeamPosition({
        teams,
        teamId: "goal-difference",
        competitionId: "BR_league_A",
        season: 2026,
      }),
    ).toBe(2);
    expect(
      getTeamPosition({
        teams,
        teamId: "other-division",
        competitionId: "BR_league_A",
        season: 2026,
      }),
    ).toBe(0);
  });

  it("moves the bottom teams to the relegation division", () => {
    const teams = Array.from({ length: 10 }, (_, index) =>
      createTeam({
        id: `team-${index + 1}`,
        points: (10 - index) * 3,
        goalsFor: (10 - index) * 3,
      }),
    );
    const competitions = [
      {
        id: "BR_league_A",
        eligibility: { nationality: "BR", teamType: "club", division: "A" },
        rules: {
          format: "league",
          hasGroupStage: false,
          hasThirdPlaceMatch: false,
          finalIsSingleGame: true,
        },
        output: [{ id: "BR_league_B", slots: 4, isRelegation: true }],
      },
    ] as Competition[];

    applyDivisionMovements({
      teams,
      season: 2026,
      competitionIds: ["BR_league_A"],
      competitions,
    });

    expect(
      teams.filter((team) => team.division === "B").map((team) => team.id),
    ).toEqual(["team-7", "team-8", "team-9", "team-10"]);
  });

  it("promotes the top teams from Série B", () => {
    const teams = Array.from({ length: 5 }, (_, index) =>
      createTeam({
        id: `team-b${index + 1}`,
        division: "B",
        points: (5 - index) * 3,
        goalsFor: (5 - index) * 3,
      }),
    );
    const competitions = [
      {
        id: "BR_league_B",
        eligibility: { nationality: "BR", teamType: "club", division: "B" },
        rules: {
          format: "league",
          hasGroupStage: false,
          hasThirdPlaceMatch: false,
          finalIsSingleGame: true,
        },
        output: [{ id: "BR_league_A", slots: 4 }],
      },
    ] as Competition[];

    applyDivisionMovements({
      teams,
      season: 2026,
      competitionIds: ["BR_league_B"],
      competitions,
    });

    expect(
      teams.filter((team) => team.division === "A").map((team) => team.id),
    ).toEqual(["team-b1", "team-b2", "team-b3", "team-b4"]);
  });
});
