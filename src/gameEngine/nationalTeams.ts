import getPositionsData from "./generators/positions";
import { generatePlayer } from "./player";
import { setStarters } from "./team";
import type { NationalRosterPreference } from "../stores/nationalRosterPreference";
import { Player, Position } from "../types/player";
import { Modality, Team } from "../types/team";

export const MAX_NATIONAL_TEAM_SQUAD_SIZE = 26;
export const MAX_CONVOCATION_RESULTS = 20;

interface GetAvailableNationalPlayersProps {
  team: Team;
  players: Record<string, Player>;
  position: Position | "all";
  teamId: string | "all";
  searchQuery: string;
  sortKey: "overall" | "age";
  sortDirection: "asc" | "desc";
}

export function getAvailableNationalPlayers({
  team,
  players,
  position,
  teamId,
  searchQuery,
  sortKey,
  sortDirection,
}: GetAvailableNationalPlayersProps): Player[] {
  if (team.type !== "national") return [];
  const calledUpIds = new Set(team.squad.playerIds);
  const query = searchQuery.toLocaleLowerCase();

  return Object.values(players)
    .filter(
      (player) =>
        !calledUpIds.has(player.id) &&
        player.nationality === team.nationality &&
        (position === "all" || player.position === position) &&
        (teamId === "all" || player.currentTeamId === teamId) &&
        player.name.toLocaleLowerCase().includes(query),
    )
    .sort((first, second) => {
      const difference =
        sortKey === "overall"
          ? first.overall - second.overall
          : first.age - second.age;
      return (
        difference * (sortDirection === "asc" ? 1 : -1) ||
        first.name.localeCompare(second.name)
      );
    })
    .slice(0, MAX_CONVOCATION_RESULTS);
}

interface PopulateNationalTeamsProps {
  teams: Record<string, Team>;
  players: Record<string, Player>;
  modality: Modality;
  userTeamId: string;
  preference: NationalRosterPreference;
  startDate: string;
}

function comparePlayers(first: Player, second: Player): number {
  return second.overall - first.overall || first.id.localeCompare(second.id);
}

export async function populateNationalTeams({
  teams,
  players,
  modality,
  userTeamId,
  preference,
  startDate,
}: PopulateNationalTeamsProps): Promise<void> {
  const positionsData = getPositionsData(modality);
  const clubPlayers = Object.values(players).filter((player) => {
    const currentTeam = player.currentTeamId
      ? teams[player.currentTeamId]
      : undefined;
    return currentTeam?.type === "club";
  });

  for (const team of Object.values(teams)) {
    if (team.type !== "national") continue;

    const rosterIds: string[] = [];
    for (const [position, data] of Object.entries(positionsData) as [
      Position,
      (typeof positionsData)[Position],
    ][]) {
      const candidates = clubPlayers
        .filter(
          (player) =>
            player.nationality === team.nationality &&
            player.position === position,
        )
        .sort(comparePlayers)
        .slice(0, data.max);

      while (candidates.length < data.max) {
        const generatedPlayer = await generatePlayer({
          position,
          team,
          modality,
          startDate,
        });
        const freeAgent = { ...generatedPlayer, currentTeamId: null };
        players[freeAgent.id] = freeAgent;
        candidates.push(freeAgent);
      }

      rosterIds.push(...candidates.map((player) => player.id));
    }

    const isUserChoosingManually =
      team.id === userTeamId && preference === "manual";
    const teamWithRoster = {
      ...team,
      squad: {
        ...team.squad,
        playerIds: isUserChoosingManually ? [] : rosterIds,
      },
    };

    teams[team.id] = isUserChoosingManually
      ? teamWithRoster
      : setStarters({
          team: teamWithRoster,
          playersMap: players,
          modality,
        });
  }
}
