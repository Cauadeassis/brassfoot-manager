"use client";

import { useMemo } from "react";
import getPositionsData from "../../../gameEngine/generators/positions";
import useGameStore from "../../../stores/useGameStore";
import TopScorerRow from "../../../components/rows/topScorerPlayer";
import styles from "./topScorers.module.css";
import { Player, PlayerStatistics } from "../../../types/player";
import {
  FiltersContainer,
  FormInput,
  FormSelect,
} from "../../../filters/components";
import { getPositionsOptions } from "../../../filters/selectOptions";
import { useTableFilters } from "../../../hooks";
import SectionHeader from "../_components/sectionHeader";
import useFiltersStore, { ScorerSortKey } from "../../../stores/useFilterStore";
import { getCompetitionName } from "../../../filters/labels";
import { getLayoutMode } from "../dashboard/_components/matchList";
import { getPlayerClub, getPlayerStats } from "../../../gameEngine/player";
import { CompetitionId } from "../../../types/competition";
import { useLocale, useTranslations } from "next-intl";

export interface ScorerPlayer extends Player {
  teamName: string;
  teamShield: string;
  displayTeamId: string | null;
  activeStats: PlayerStatistics;
}
export default function TopScorers() {
  const locale = useLocale();
  const t = useTranslations("topScorers");
  const tc = useTranslations("common");
  const teamsDict = useGameStore((state) => state.teams);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const season = useGameStore((state) => state.season);
  const modality = useGameStore((state) => state.modality);
  const playersMap = useGameStore((state) => state.players);
  const competitionsDict = useGameStore((state) => state.competitions) || {};
  const setFilter = useFiltersStore((state) => state.setFilter);
  const layoutMode = getLayoutMode({ cardWidth: 550, compactWidth: 950 });
  const competitionId = useFiltersStore(
    (state) => state.topScorersPage.competitionId || "all",
  );
  const teamSearchQuery = useFiltersStore(
    (state) => state.topScorersPage.teamSearchQuery,
  );

  const {
    searchQuery,
    position,
    sortConfig,
    handlePositionChange,
    handleSort,
    getSortIcon,
  } = useTableFilters<ScorerSortKey>({
    pageKey: "topScorersPage",
    userTeamId: userTeamId || "",
  });

  const POSITIONS_DATA = useMemo(
    () => (modality ? getPositionsData(modality, locale) : null),
    [locale, modality],
  );
  const positionsOptions = useMemo(
    () => getPositionsOptions({ modality, locale }),
    [locale, modality],
  );

  const competitionOptions = useMemo(() => {
    const opts = Object.values(competitionsDict).map((c) => ({
      value: c.id,
      label: getCompetitionName({ length: 1, key: c.id, locale }),
    }));
    return [{ value: "all", label: t("allCompetitions") }, ...opts];
  }, [competitionsDict, locale, t]);
  const top20Scorers = useMemo(() => {
    const queryLower = searchQuery.toLowerCase();
    const teamQueryLower = teamSearchQuery.trim().toLowerCase();
    const filtered: ScorerPlayer[] = [];
    for (const player of Object.values(playersMap)) {
      const club = getPlayerClub({ player, teamsMap: teamsDict });
      const teamName = club?.name ?? t("freeAgent");
      if (teamQueryLower && !teamName.toLowerCase().includes(teamQueryLower))
        continue;
      if (position !== "all" && player.position !== position) continue;
      if (position !== "GK" && player.position === "GK") continue;
      if (queryLower && !player.name.toLowerCase().includes(queryLower))
        continue;
      const aggregatedStats = getPlayerStats({
        player,
        season,
        competitionId,
      });
      const isRelevant =
        aggregatedStats.role === "attacker"
          ? aggregatedStats.goals > 0 || aggregatedStats.assists > 0
          : aggregatedStats.defenses > 0;
      if (!isRelevant) continue;
      filtered.push({
        ...player,
        teamName,
        teamShield: club?.shield ?? "",
        displayTeamId: club?.id ?? null,
        activeStats: aggregatedStats,
      });
    }

    const { key, direction } = sortConfig;
    const multiplier = direction === "asc" ? 1 : -1;
    const getSortValue = (player: ScorerPlayer): number => {
      const { activeStats } = player;
      switch (key) {
        case "goals":
          return activeStats.role === "attacker" ? activeStats.goals : 0;
        case "assists":
          return activeStats.role === "attacker" ? activeStats.assists : 0;
        case "defenses":
          return activeStats.role === "goalkeeper" ? activeStats.defenses : 0;
        case "matchesPlayed":
          return activeStats.matchesPlayed;
        default:
          return 0;
      }
    };

    return filtered
      .sort((a, b) => {
        return (getSortValue(a) - getSortValue(b)) * multiplier;
      })
      .slice(0, 20);
  }, [
    teamsDict,
    searchQuery,
    teamSearchQuery,
    position,
    sortConfig,
    season,
    competitionId,
    playersMap,
    t,
  ]);

  if (!modality || !userTeamId || !POSITIONS_DATA) return null;

  const competitionName = useMemo(() => {
    if (competitionId === "all") return t("all");
    try {
      return getCompetitionName({ length: 1, key: competitionId, locale });
    } catch (error) {
      return t("unknownCompetition");
    }
  }, [competitionId, locale, t]);

  const emptyMessage = position === "GK" ? t("noDefenses") : t("noGoals");

  return (
    <section>
      <SectionHeader
        title={t("title")}
        meta={[
          ` — ${competitionName}`,
          position !== "all"
            ? ` — ${POSITIONS_DATA[position].label.plural}`
            : null,
          teamSearchQuery ? ` — ${teamSearchQuery}` : null,
        ].filter(Boolean)}
        defaultMeta={` — ${t("topTwenty")}`}
      />

      <FiltersContainer>
        <FormInput
          placeholder={tc("searchPlayer")}
          value={searchQuery}
          onChange={(e) =>
            setFilter("topScorersPage", "searchQuery", e.target.value)
          }
        />
        <FormInput
          placeholder={tc("searchTeam")}
          value={teamSearchQuery}
          onChange={(e) =>
            setFilter("topScorersPage", "teamSearchQuery", e.target.value)
          }
        />
        <FormSelect
          value={position}
          options={positionsOptions}
          onChange={handlePositionChange}
        />
        <FormSelect
          value={competitionId}
          options={competitionOptions}
          onChange={(e) =>
            setFilter(
              "topScorersPage",
              "competitionId",
              e.target.value as CompetitionId | "all",
            )
          }
        />
      </FiltersContainer>
      {layoutMode === "card" ? (
        <div className={styles?.mobileList || "mobile-scorers-list"}>
          {top20Scorers.length === 0 ? (
            <p className={styles?.message || "text-muted"}>{emptyMessage}</p>
          ) : (
            top20Scorers.map((scorerPlayer, index) => (
              <TopScorerRow
                key={scorerPlayer.id}
                scorerPlayer={scorerPlayer}
                index={index}
                layoutMode={layoutMode}
              />
            ))
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{tc("player")}</th>
              <th>{tc("team")}</th>
              <th>{tc("position")}</th>
              <th
                onClick={() => handleSort("matchesPlayed")}
                style={{ cursor: "pointer" }}
              >
                {t("matches")} {getSortIcon("matchesPlayed")}
              </th>
              {position === "GK" ? (
                <th
                  onClick={() => handleSort("defenses")}
                  style={{ cursor: "pointer" }}
                >
                  {t("defenses")} {getSortIcon("defenses")}
                </th>
              ) : (
                <>
                  <th
                    onClick={() => handleSort("goals")}
                    style={{ cursor: "pointer" }}
                  >
                    {t("goals")} {getSortIcon("goals")}
                  </th>
                  <th
                    onClick={() => handleSort("assists")}
                    style={{ cursor: "pointer" }}
                  >
                    {t("assists")} {getSortIcon("assists")}
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {top20Scorers.length === 0 ? (
              <tr>
                <td
                  colSpan={position === "GK" ? 6 : 7}
                  className={styles?.message || "text-muted"}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              top20Scorers.map((scorerPlayer, index) => (
                <TopScorerRow
                  key={scorerPlayer.id}
                  scorerPlayer={scorerPlayer}
                  index={index}
                  layoutMode={layoutMode}
                />
              ))
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
