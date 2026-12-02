import {
  MatchEvent,
  MatchTeams,
  Shot,
  ShotLog,
  MatchSide,
  MatchTeamsNumbers,
  FoulSetPiece,
  SetPieceOutcome,
  Foul,
  FoulIncident,
} from "../../../types/match";
import { simulateOpportunities } from "../orchestrator";
import { getGoalkeeper, getSquad, getStarters } from "../../team";
import { Player } from "../../../types/player";
import { simulateFoul } from "../fouls";
import { simulateSetPieceShot } from "../simulator";

interface GenerateMinutesProperties {
  eventQuantity: number;
  minimumMinute: number;
  maximumMinute: number;
}

interface GenerateShotEventsProperties extends MatchTeams {
  possession: MatchTeamsNumbers;
  playersMap: Record<string, Player>;
}

interface MapToEventsProperties {
  logs: ShotLog[];
  side: MatchSide;
  shield: string;
}

function getShotFromLog(log: ShotLog): Shot {
  switch (log.type) {
    case "open_play":
      return { type: "open_play", result: log.result };
    case "corner":
      return { type: "corner", result: log.result };
    case "free_kick":
      return { type: "free_kick", result: log.result };
  }
}

export function generateMinutes({
  eventQuantity,
  minimumMinute,
  maximumMinute,
}: GenerateMinutesProperties): number[] {
  const minutesSet = new Set<number>();
  while (minutesSet.size < eventQuantity) {
    minutesSet.add(
      minimumMinute +
        Math.floor(Math.random() * (maximumMinute - minimumMinute)),
    );
  }
  return Array.from(minutesSet).sort((a, b) => a - b);
}

function mapToEvents({
  logs,
  side,
  shield,
}: MapToEventsProperties): MatchEvent[] {
  const baseEventsQuantity = logs.filter((log) => log.type !== "corner").length;

  const baseMinutes = generateMinutes({
    eventQuantity: baseEventsQuantity,
    minimumMinute: 1,
    maximumMinute: 90,
  });

  const generatedEvents: MatchEvent[] = [];
  let baseMinuteIndex = 0;

  logs.forEach((log) => {
    const isSubsequentEvent =
      log.type === "corner" && generatedEvents.length > 0;
    const eventMinute = isSubsequentEvent
      ? generatedEvents[generatedEvents.length - 1].minute
      : (baseMinutes[baseMinuteIndex++] ?? 90);

    generatedEvents.push({
      minute: eventMinute,
      type: "shot",
      shot: getShotFromLog(log),
      side,
      shield,
      shooter: log.shooter,
      ...(log.goalkeeper && { goalkeeper: log.goalkeeper }),
      ...(log.assistant && { assistant: log.assistant }),
    });
  });

  return generatedEvents;
}

function generateShotEvents({
  possession,
  homeTeam,
  awayTeam,
  playersMap,
}: GenerateShotEventsProperties): MatchEvent[] {
  const { homeShotLogs, awayShotLogs } = simulateOpportunities({
    matchPossession: possession,
    homeTeam,
    awayTeam,
    playersMap,
  });

  return [
    ...mapToEvents({
      logs: homeShotLogs,
      side: "home",
      shield: homeTeam.shield,
    }),
    ...mapToEvents({
      logs: awayShotLogs,
      side: "away",
      shield: awayTeam.shield,
    }),
  ];
}

interface GenerateTeamEventsProps extends MatchTeams {
  playersMap: Record<string, Player>;
}

export function createFoulEvent({
  foul,
  outcome,
  minute,
  fouledTeamIsHome,
  homeTeam,
  awayTeam,
  goalkeeper,
}: {
  foul: FoulIncident;
  outcome: SetPieceOutcome;
  minute: number;
  fouledTeamIsHome: boolean;
  homeTeam: MatchTeams["homeTeam"];
  awayTeam: MatchTeams["awayTeam"];
  goalkeeper: Player;
}): MatchEvent {
  const sufferedTeam = fouledTeamIsHome ? homeTeam : awayTeam;
  let completedFoul: Foul;
  if (foul.setPiece === "penalty") {
    if (outcome === "blocked") {
      throw new Error("A penalty cannot be blocked by a wall.");
    }
    completedFoul = {
      ...foul,
      setPiece: "penalty",
      outcome,
      ...(outcome === "saved" && { goalkeeper }),
    };
  } else {
    completedFoul = {
      ...foul,
      setPiece: "free_kick",
      outcome,
      ...(outcome === "saved" && { goalkeeper }),
    };
  }

  return {
    minute,
    type: "foul",
    side: fouledTeamIsHome ? "home" : "away",
    shield: sufferedTeam.shield,
    foul: completedFoul,
  };
}

function generateFoulEvents({
  homeTeam,
  awayTeam,
  playersMap,
}: GenerateTeamEventsProps): MatchEvent[] {
  const homePlayers = getStarters({ team: homeTeam, playersMap }).filter(
    (player) => !player.injury,
  );
  const awayPlayers = getStarters({ team: awayTeam, playersMap }).filter(
    (player) => !player.injury,
  );
  const setPieces: FoulSetPiece[] = ["free_kick", "free_kick"];
  if (Math.random() < 0.25) setPieces.push("penalty");
  const minutes = generateMinutes({
    eventQuantity: setPieces.length,
    minimumMinute: 1,
    maximumMinute: 90,
  });
  const foulEvents: MatchEvent[] = [];

  setPieces.forEach((setPiece, index) => {
    const minute = minutes[index];
    const fouledTeamIsHome = Math.random() < 0.5;
    const fouledTeamPlayers = fouledTeamIsHome ? homePlayers : awayPlayers;
    const opposingTeamPlayers = fouledTeamIsHome ? awayPlayers : homePlayers;
    const defendingTeam = fouledTeamIsHome ? awayTeam : homeTeam;
    const goalkeeper = getGoalkeeper({
      team: defendingTeam,
      playersMap,
    });
    const foul = simulateFoul({
      fouledTeamPlayers,
      opposingTeamPlayers,
      setPiece,
    });
    if (!foul) return;
    const outcome = simulateSetPieceShot({
      shooter: foul.playerSuffered,
      goalkeeper,
      setPiece,
      distanceFromGoal: foul.distanceFromGoal,
    });

    foulEvents.push(
      createFoulEvent({
        foul,
        outcome,
        minute,
        fouledTeamIsHome,
        homeTeam,
        awayTeam,
        goalkeeper,
      }),
    );
  });

  return foulEvents;
}

function generateSubstitutionEvents({
  homeTeam,
  awayTeam,
  playersMap,
}: GenerateTeamEventsProps): MatchEvent[] {
  const substitutionEvents: MatchEvent[] = [];
  const teamsData = [
    { team: homeTeam, side: "home" as const },
    { team: awayTeam, side: "away" as const },
  ];

  teamsData.forEach(({ team, side }) => {
    const starterIds = new Set(team.squad.starterIds);
    const playersOut = getStarters({ team, playersMap }).filter(
      (player) => !player.injury,
    );
    const playersIn = getSquad({ team, playersMap }).filter(
      (player) => !player.injury && !starterIds.has(player.id),
    );

    [60, 65, 75]
      .filter(() => Math.random() < 0.7)
      .forEach((baseMinute) => {
        if (playersOut.length === 0 || playersIn.length === 0) return;

        const playerOutIndex = Math.floor(Math.random() * playersOut.length);
        const playerInIndex = Math.floor(Math.random() * playersIn.length);
        const [playerOut] = playersOut.splice(playerOutIndex, 1);
        const [playerIn] = playersIn.splice(playerInIndex, 1);

        substitutionEvents.push({
          minute: baseMinute + Math.floor(Math.random() * 5),
          type: "substitution" as const,
          side,
          shield: team.shield,
          playerOut,
          playerIn,
        });
      });
  });

  return substitutionEvents;
}

interface GenerateEventsProps extends GenerateTeamEventsProps {
  possession: MatchTeamsNumbers;
}
export function generateEvents({
  homeTeam,
  awayTeam,
  possession,
  playersMap,
}: GenerateEventsProps): MatchEvent[] {
  return [
    ...generateShotEvents({ possession, homeTeam, awayTeam, playersMap }),
    ...generateFoulEvents({ homeTeam, awayTeam, playersMap }),
    ...generateSubstitutionEvents({ homeTeam, awayTeam, playersMap }),
  ].sort((a, b) => a.minute - b.minute);
}
