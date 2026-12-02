import {
  getStandings,
  getTeamPosition,
} from "../../gameEngine/managers/standings";
import { Team } from "../../types/team";

const createTeam = ({
  id,
  nationality = "BR",
  division = "A",
  points,
  goalsFor,
  goalsAgainst,
  wins,
}: {
  id: string;
  nationality?: string;
  division?: string;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  wins: number;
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
    },
  }) as unknown as Team;

describe("league standings", () => {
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
      goalsAgainst: 0,
      wins: 10,
    }),
    createTeam({
      id: "other-nationality",
      nationality: "AR",
      points: 30,
      goalsFor: 50,
      goalsAgainst: 0,
      wins: 10,
    }),
  ];

  it("sorts by points, goal difference, goals scored, then wins", () => {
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

  it("returns the team's one-based position, or zero when absent", () => {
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
});
