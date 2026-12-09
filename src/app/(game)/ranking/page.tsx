"use client";

import React, { useMemo } from "react";
import useGameStore from "../../../stores/useGameStore";
import { TeamBadge } from "../../../components/badges";
import { Team } from "../../../types/team";
import styles from "./ranking.module.css";
import { getLastMatches } from "../../../gameEngine/match/state";
import { getMatchResult } from "../../../gameEngine/match/progression";
import { Result } from "../../../types/match";
import SectionHeader from "../_components/sectionHeader";
import LastMatches from "../../../components/lastMatches";
import { useTranslations } from "next-intl";

interface RankingTeamRowProps {
  team: Team;
  position: number;
  lastMatchesResults: Result[];
}

interface RankingTeam extends Team {
  lastMatchesResults: Result[];
}

function RankingTeamRow({
  team,
  position,
  lastMatchesResults,
}: RankingTeamRowProps) {
  return (
    <tr className={styles.rankingTeamRow}>
      <td>{position}</td>
      <td>
        <TeamBadge
          teamId={team.id}
          teamShield={team.shield}
          teamName={team.name}
        />
      </td>
      <td className={styles.score}>{Math.round(team.rankingScore)}</td>
      <td>
        <LastMatches results={lastMatchesResults} />
      </td>
    </tr>
  );
}

export default function Ranking() {
  const t = useTranslations("ranking");
  const calendar = useGameStore((state) => state.calendar);
  const teams = Object.values(useGameStore((state) => state.teams));
  const rankedTeams = useMemo<RankingTeam[]>(() => {
    return [...teams]
      .sort((a, b) => b.rankingScore - a.rankingScore)
      .map((team) => ({
        ...team,
        lastMatchesResults: getLastMatches({
          calendar,
          targetTeamId: team.id,
        }).map((match) =>
          getMatchResult({
            scoredGoals:
              match.homeTeamId === team.id
                ? match.goals.home
                : match.goals.away,
            concededGoals:
              match.homeTeamId === team.id
                ? match.goals.away
                : match.goals.home,
          }),
        ),
      }));
  }, [teams, calendar]);
  return (
    <section>
      <SectionHeader title={t("title")} meta={[` — ${t("bestTeams")}`]} />
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{t("team")}</th>
            <th>{t("points")}</th>
            <th>{t("recentMatches")}</th>
          </tr>
        </thead>
        <tbody>
          {rankedTeams.length === 0 ? (
            <tr>
              <td colSpan={4} className={styles.message}>
                {t("noTeams")}
              </td>
            </tr>
          ) : (
            rankedTeams.map((team, index) => (
              <RankingTeamRow
                key={team.id}
                team={team}
                position={index + 1}
                lastMatchesResults={team.lastMatchesResults}
              />
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}
