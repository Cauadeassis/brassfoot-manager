import { getInitialQualifiedTeamIds } from "./qualifications";
import { populateNationalTeams } from "./nationalTeams";
import generateSeason from "./generators/season";
import { generateSquad } from "./team";
import type { NationalRosterPreference } from "../stores/nationalRosterPreference";
import type { Player } from "../types/player";
import type { GameState } from "../types/state";
import type { Modality, Team } from "../types/team";

interface InitializeCareerProps {
  teams: Record<string, Team>;
  userTeamId: string;
  modality: Modality;
  nationalRosterPreference: NationalRosterPreference;
  startDate?: string;
  season?: number;
}

export async function initializeCareer({
  teams,
  userTeamId,
  modality,
  nationalRosterPreference,
  startDate = "2026-01-01",
  season = Number(startDate.slice(0, 4)),
}: InitializeCareerProps): Promise<GameState> {
  const teamsRecord = { ...teams };
  const playersRecord: Record<string, Player> = {};

  for (const team of Object.values(teamsRecord)) {
    if (team.type !== "club") continue;
    const { updatedTeam, squad } = await generateSquad({
      team,
      modality,
      startDate,
    });
    squad.forEach((player) => {
      playersRecord[player.id] = player;
    });
    teamsRecord[updatedTeam.id] = updatedTeam;
  }

  await populateNationalTeams({
    teams: teamsRecord,
    players: playersRecord,
    modality,
    userTeamId,
    preference: nationalRosterPreference,
    startDate,
  });

  const teamValues = Object.values(teamsRecord);
  const teamPlayerIdsByTeam = Object.fromEntries(
    teamValues.map((team) => [
      team.id,
      team.id === userTeamId &&
      team.type === "national" &&
      nationalRosterPreference === "manual"
        ? Object.values(playersRecord)
            .filter((player) => player.nationality === team.nationality)
            .map((player) => player.id)
        : team.squad.starterIds,
    ]),
  );
  const { calendar, competitions } = generateSeason({
    teams: teamValues,
    season,
    qualifiedTeamIds: getInitialQualifiedTeamIds(teamValues),
    teamPlayerIdsByTeam,
  });

  return {
    careerId: crypto.randomUUID(),
    playTimeSeconds: 0,
    currentDate: startDate,
    modality,
    season,
    status: "IDLE",
    teams: teamsRecord,
    players: playersRecord,
    payrollSalaryDays: {},
    userTeamId,
    competitions,
    competitionHistory: {},
    calendar,
    notifications: [],
    results: [],
  };
}
