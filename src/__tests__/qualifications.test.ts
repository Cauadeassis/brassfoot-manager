import {
  getInitialQualifiedTeamIds,
  getNextSeasonQualifiedTeamIds,
} from "../gameEngine/qualifications";
import generateSeason from "../gameEngine/generators/season";
import { CompetitionState } from "../types/competition";
import { Team } from "../types/team";

const createTeam = (id: string, rankingScore: number): Team =>
  ({
    id,
    nationality: "BR",
    type: "club",
    division: "A",
    rankingScore,
    overall: rankingScore,
  }) as Team;

const createNationalTeam = (
  id: string,
  nationality: Team["nationality"],
  rankingScore: number,
): Team =>
  ({
    ...createTeam(id, rankingScore),
    nationality,
    type: "national",
  }) as Team;

describe("continental qualification", () => {
  it("uses team strength to seed the first season's national league slots", () => {
    const teams = Array.from({ length: 8 }, (_, index) =>
      createTeam(`br-${index + 1}`, 100 - index),
    );

    const qualified = getInitialQualifiedTeamIds(teams);

    expect(qualified.southAmerican_clubs_competition).toEqual([
      "br-1",
      "br-2",
      "br-3",
      "br-4",
      "br-5",
      "br-6",
    ]);
    expect(qualified.worldClubs).toBeUndefined();
  });

  it("seeds national qualifiers without entering teams into finals prematurely", () => {
    const teams = [
      createNationalTeam("france", "FR", 90),
      createNationalTeam("england", "GB", 85),
      createNationalTeam("brazil", "BR", 95),
    ];

    const qualified = getInitialQualifiedTeamIds(teams);

    expect(qualified.worldCupQualifiers).toEqual([
      "france",
      "england",
      "brazil",
    ]);
    expect(qualified.european_cupQualifiers).toEqual(["france", "england"]);
    expect(qualified.worldCup).toBeUndefined();
    expect(qualified.european_cup).toBeUndefined();
  });

  it("qualifies the top national league teams for the following season", () => {
    const teams = Object.fromEntries(
      Array.from({ length: 7 }, (_, index) => {
        const team = createTeam(`br-${index + 1}`, 100 - index);
        return [team.id, team];
      }),
    );
    const competition: CompetitionState = {
      id: "BR_league_A",
      matches: [],
      stats: [],
      standings: Object.keys(teams).map((teamId, index) => ({
        teamId,
        points: 21 - index * 3,
        wins: 7 - index,
        draws: 0,
        losses: index,
        goalsFor: 14 - index,
        goalsAgainst: index,
        matchesPlayed: 7,
      })),
    };

    const qualified = getNextSeasonQualifiedTeamIds({
      competitions: [competition],
      teams,
    });

    expect(qualified.southAmerican_clubs_competition).toEqual([
      "br-1",
      "br-2",
      "br-3",
      "br-4",
      "br-5",
      "br-6",
    ]);
  });

  it("qualifies national teams from their qualifying league standings", () => {
    const teams = Object.fromEntries(
      [
        createNationalTeam("france", "FR", 90),
        createNationalTeam("england", "GB", 85),
        createNationalTeam("brazil", "BR", 95),
      ].map((team) => [team.id, team]),
    );
    const qualifier: CompetitionState = {
      id: "worldCupQualifiers",
      matches: [],
      stats: [],
      standings: [
        {
          teamId: "england",
          points: 6,
          wins: 2,
          draws: 0,
          losses: 0,
          goalsFor: 4,
          goalsAgainst: 1,
          matchesPlayed: 2,
        },
        {
          teamId: "france",
          points: 3,
          wins: 1,
          draws: 0,
          losses: 1,
          goalsFor: 2,
          goalsAgainst: 2,
          matchesPlayed: 2,
        },
      ],
    };

    const qualified = getNextSeasonQualifiedTeamIds({
      competitions: [qualifier],
      teams,
    });

    expect(qualified.worldCup).toEqual(["england", "france"]);
  });

  it("schedules annual qualifiers and only includes teams qualified for a World Cup year", () => {
    const teams = [
      createNationalTeam("france", "FR", 90),
      createNationalTeam("england", "GB", 85),
      createNationalTeam("brazil", "BR", 95),
    ];
    const qualifiedTeamIds = getInitialQualifiedTeamIds(teams);
    const firstSeason = generateSeason({
      teams,
      season: 2026,
      qualifiedTeamIds,
    });
    expect(firstSeason.competitions.map(({ id }) => id)).toContain(
      "worldCupQualifiers",
    );
    expect(firstSeason.competitions.map(({ id }) => id)).not.toContain(
      "worldCup",
    );

    const qualified = getNextSeasonQualifiedTeamIds({
      teams: Object.fromEntries(teams.map((team) => [team.id, team])),
      competitions: [
        {
          id: "worldCupQualifiers",
          matches: [],
          stats: [],
          standings: [
            {
              teamId: "england",
              points: 6,
              wins: 2,
              draws: 0,
              losses: 0,
              goalsFor: 4,
              goalsAgainst: 1,
              matchesPlayed: 2,
            },
            {
              teamId: "france",
              points: 3,
              wins: 1,
              draws: 0,
              losses: 1,
              goalsFor: 2,
              goalsAgainst: 2,
              matchesPlayed: 2,
            },
          ],
        },
      ],
    });
    const WorldCupYear = generateSeason({
      teams,
      season: 2030,
      qualifiedTeamIds: qualified,
    });
    const worldCup = WorldCupYear.competitions.find(
      ({ id }) => id === "worldCup",
    );

    expect(worldCup?.standings.map(({ teamId }) => teamId).sort()).toEqual([
      "england",
      "france",
    ]);
  });
});
