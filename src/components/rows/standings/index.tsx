"use client";

import useGameStore from "../../../stores/useGameStore";
import { HistoryKey, Team } from "../../../types/team";
import styles from "./standings.module.css";
import { TeamBadge } from "../../badges";
import { getTeamStats } from "../../../gameEngine/team";
import { CompetitionId } from "../../../types/competition";

import React from "react";
import { ZoneData } from "../../../app/(game)/overview/_components/Standings";
interface StandingsRowProps {
  team: Team;
  index: number;
  historyKey: HistoryKey;
  variant?: "full" | "mini";
  zone?: ZoneData;
}

const goalDifferenceMap = {
  1: { prefix: "+", color: "green-color" },
  0: { prefix: "", color: "" },
  [-1]: { prefix: "", color: "red-color" },
};

function StandingsRow({
  team,
  index,
  variant = "full",
  historyKey,
  zone,
}: StandingsRowProps) {
  const userTeamId = useGameStore((state) => state.userTeamId);
  const separatorIndex = historyKey.indexOf("_");
  const season = Number(historyKey.slice(0, separatorIndex));
  const competitionId = historyKey.slice(separatorIndex + 1) as CompetitionId;
  const { wins, draws, losses, goalsFor, goalsAgainst, points } = getTeamStats({
    team,
    season,
    competitionId,
  });
  const goalsDifference = goalsFor - goalsAgainst;
  const sign = Math.sign(goalsDifference) as 1 | 0 | -1;
  const { prefix, color: gdColorClass } = goalDifferenceMap[sign];
  const formattedGD = `${prefix}${goalsDifference}`;
  const isUserTeam = team.id === userTeamId;
  const rowClass = zone?.rowClass
    ? styles[zone.rowClass]
    : isUserTeam
      ? styles.greenHighlight
      : "";
  return (
    <tr className={`${styles.standingsRow} ${rowClass}`}>
      <td className={zone?.colorClass || ""}>{index + 1}</td>
      <td>
        <TeamBadge
          teamId={team.id}
          teamShield={team.shield}
          teamName={team.name}
        />
      </td>
      {variant === "full" && (
        <>
          <td>{wins}</td>
          <td>{draws}</td>
          <td>{losses}</td>
          <td>{goalsFor}</td>
          <td>{goalsAgainst}</td>
        </>
      )}
      <td className={variant === "full" ? gdColorClass : ""}>{formattedGD}</td>
      <td className={styles.points}>{points}</td>
    </tr>
  );
}

export default React.memo(StandingsRow);
