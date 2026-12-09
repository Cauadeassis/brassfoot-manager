"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import SectionHeader from "../../../_components/sectionHeader";
import { TeamBadge } from "../../../../../components/badges";
import useGameStore from "../../../../../stores/useGameStore";
import { CompetitionId } from "../../../../../types/competition";
import styles from "./groupStandings.module.css";

export default function GroupStandings({
  competitionId,
}: {
  competitionId: CompetitionId;
}) {
  const t = useTranslations("competitions");
  const competitions = useGameStore((state) => state.competitions);
  const teams = useGameStore((state) => state.teams);
  const competition = competitions.find(({ id }) => id === competitionId);

  const groups = useMemo(() => {
    const standingsByGroup = new Map<
      string,
      NonNullable<typeof competition>["standings"]
    >();
    competition?.standings.forEach((standing) => {
      if (!standing.groupId) return;
      const standings = standingsByGroup.get(standing.groupId) ?? [];
      standings.push(standing);
      standingsByGroup.set(standing.groupId, standings);
    });

    return [...standingsByGroup.entries()]
      .sort(([firstId], [secondId]) => firstId.localeCompare(secondId))
      .map(([groupId, standings]) => ({
        groupId,
        standings: standings.sort((first, second) => {
          if (second.points !== first.points) {
            return second.points - first.points;
          }
          const firstGoalDifference = first.goalsFor - first.goalsAgainst;
          const secondGoalDifference = second.goalsFor - second.goalsAgainst;
          if (secondGoalDifference !== firstGoalDifference) {
            return secondGoalDifference - firstGoalDifference;
          }
          if (second.goalsFor !== first.goalsFor) {
            return second.goalsFor - first.goalsFor;
          }
          if (second.wins !== first.wins) return second.wins - first.wins;
          return first.teamId.localeCompare(second.teamId);
        }),
      }));
  }, [competition]);

  return (
    <section className={styles.groupStandings}>
      <SectionHeader title={t("groupStandings")} />
      {groups.length === 0 ? (
        <p>{t("noTeams")}</p>
      ) : (
        <div className={styles.groups}>
          {groups.map(({ groupId, standings }) => (
            <div className={styles.group} key={groupId}>
              <h3>{t("groupName", { name: groupId })}</h3>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t("team")}</th>
                    <th>J</th>
                    <th>V</th>
                    <th>E</th>
                    <th>D</th>
                    <th>{t("goalsFor")}</th>
                    <th>{t("goalsAgainst")}</th>
                    <th>{t("goalDifference")}</th>
                    <th>{t("points")}</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((standing, index) => {
                    const team = teams[standing.teamId];
                    const goalDifference =
                      standing.goalsFor - standing.goalsAgainst;
                    return (
                      <tr key={standing.teamId}>
                        <td>{index + 1}</td>
                        <td>
                          {team ? (
                            <TeamBadge
                              teamId={team.id}
                              teamShield={team.shield}
                              teamName={team.name}
                            />
                          ) : (
                            standing.teamId
                          )}
                        </td>
                        <td>{standing.matchesPlayed}</td>
                        <td>{standing.wins}</td>
                        <td>{standing.draws}</td>
                        <td>{standing.losses}</td>
                        <td>{standing.goalsFor}</td>
                        <td>{standing.goalsAgainst}</td>
                        <td>{goalDifference}</td>
                        <td>{standing.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
