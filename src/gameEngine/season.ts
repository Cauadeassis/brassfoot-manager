import COMPETITIONS from "../data/competitions";
import { CompetitionId } from "../types/competition";
import { GameState } from "../types/state";
import { Team } from "../types/team";
import generateSeason from "./generators/season";
import { getStandings } from "./managers/standings";
import { getNextSeasonQualifiedTeamIds } from "./qualifications";
import { finalizeCompetitions } from "./season/finalization";

export function isSeasonComplete(state: GameState): boolean {
  const matches = state.calendar.flatMap((day) => day.matches);

  return matches.length > 0 && matches.every((match) => match.simulated);
}

function applyLeagueMovement({
  state,
  season,
}: {
  state: GameState;
  season: number;
}): void {
  const teamValues = Object.values(state.teams);
  const competitions = new Map(
    COMPETITIONS.map((competition) => [competition.id, competition]),
  );
  const activeCompetitionIds = new Set(
    state.competitions.map((competition) => competition.id),
  );
  const nationalities = new Set(
    teamValues
      .filter((team) => team.type === "club")
      .map((team) => team.nationality),
  );

  nationalities.forEach((nationality) => {
    const divisionAId = `${nationality}_league_A` as CompetitionId;
    const divisionBId = `${nationality}_league_B` as CompetitionId;
    const divisionACompetition = competitions.get(divisionAId);
    const divisionBCompetition = competitions.get(divisionBId);
    if (
      !divisionACompetition ||
      !divisionBCompetition ||
      !activeCompetitionIds.has(divisionAId) ||
      !activeCompetitionIds.has(divisionBId)
    ) {
      return;
    }

    const relegation = divisionACompetition.output?.find(
      (target) => target.id === divisionBId && target.isRelegation,
    );
    const promotion = divisionBCompetition.output?.find(
      (target) => target.id === divisionAId && !target.isRelegation,
    );
    if (!relegation || !promotion) return;

    const divisionA = getStandings({
      teams: teamValues,
      competitionId: divisionAId,
      season,
    });
    const divisionB = getStandings({
      teams: teamValues,
      competitionId: divisionBId,
      season,
    });

    if (relegation.slots > 0) {
      divisionA.slice(-relegation.slots).forEach((team) => {
        team.division = "B";
      });
    }
    if (promotion.slots > 0) {
      divisionB.slice(0, promotion.slots).forEach((team) => {
        team.division = "A";
      });
    }
  });
}

export function advanceSeason(state: GameState): boolean {
  const nextYear = Math.max(
    Number(state.currentDate.slice(0, 4)),
    state.season + 1,
  );
  if (!isSeasonComplete(state)) return false;

  const completedSeason = state.season;
  finalizeCompetitions(state, completedSeason);
  const qualifiedTeamIds = getNextSeasonQualifiedTeamIds({
    competitions: state.competitions,
    teams: state.teams,
  });
  applyLeagueMovement({ state, season: completedSeason });

  const newSeason = generateSeason({
    teams: Object.values(state.teams),
    season: nextYear,
    qualifiedTeamIds,
  });

  state.season = nextYear;
  state.currentDate = `${nextYear}-01-01`;
  state.calendar = newSeason.calendar;
  state.competitions = newSeason.competitions;
  state.results = [];
  state.status = "IDLE";
  return true;
}
