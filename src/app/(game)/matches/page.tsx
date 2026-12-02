"use client";

import useGameStore from "../../../stores/useGameStore";
import MatchRow, { getRoundLabel } from "../../../components/rows/match";
import { useMemo } from "react";
import { FiltersContainer, FormSelect } from "../../../filters/components";

import COMPETITIONS from "../../../data/competitions";
import { getTeamsOptions, monthsOptions } from "../../../filters/selectOptions";
import SectionHeader from "../_components/sectionHeader";
import useFiltersStore from "../../../stores/useFilterStore";
import { isEligible } from "../../../gameEngine/generators/season";
import { getCompetition } from "../../../utils";
import { getCompetitionName } from "../../../filters/labels";
import styles from "./matches.module.css";
import { getLayoutMode } from "../dashboard/_components/matchList";
import { useLocale, useTranslations } from "next-intl";

export default function Calendar() {
  const locale = useLocale();
  const t = useTranslations("matchesPage");
  const tm = useTranslations("matchRow");
  const calendar = useGameStore((state) => state.calendar);
  const teamsDict = useGameStore((state) => state.teams);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const activeCompetitions = useGameStore((state) => state.competitions);
  const { month, teamId } = useFiltersStore((state) => state.calendarPage);
  const { generalCompetitionId: competitionId } = useFiltersStore(
    (state) => state.globalFilters,
  );
  const setFilter = useFiltersStore((state) => state.setFilter);
  const allMatches = useMemo(() => {
    return calendar.flatMap((day) => day.matches);
  }, [calendar]);
  const filteredMatches = useMemo(() => {
    return allMatches.filter((match) => {
      const matchMonth = parseInt(match.date.split("-")[1], 10) - 1;
      const isMonthMatch = month === "all" || matchMonth === month;
      const isCompetitionMatch = match.competitionId === competitionId;
      const isTeamMatch =
        teamId === "all" ||
        match.homeTeamId === teamId ||
        match.awayTeamId === teamId;
      return isMonthMatch && isCompetitionMatch && isTeamMatch;
    });
  }, [allMatches, month, competitionId, teamId]);
  const simplifiedTeams = useMemo(() => {
    let eligibleTeams = Object.values(teamsDict);
    if (competitionId !== null) {
      const competition = COMPETITIONS.find((c) => c.id === competitionId);
      if (competition) {
        eligibleTeams = eligibleTeams.filter((team) =>
          isEligible({ team, eligibility: competition.eligibility }),
        );
      }
    }

    return eligibleTeams
      .map((team) => ({ id: team.id, name: team.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teamsDict, competitionId]);
  if (!userTeamId) return null;
  if (!calendar || calendar.length === 0) {
    return <p>{t("loading")}</p>;
  }

  const competitionName = useMemo(() => {
    if (!competitionId) return t("noCompetition");
    try {
      return getCompetitionName({
        length: 1,
        key: competitionId,
        locale,
      });
    } catch (error) {
      console.error(error);
    }
  }, [competitionId, locale, t]);

  const layoutMode = getLayoutMode({ compactWidth: 850 });
  console.log(layoutMode);
  if (!competitionId)
    return (
      <div>
        <p>{t("selectCompetition")}</p>
      </div>
    );

  return (
    <section>
      <SectionHeader
        title={t("title")}
        meta={[
          ` — ${competitionName}`,
          teamId !== "all" ? ` — ${teamsDict[teamId]?.name}` : null,
        ].filter(Boolean)}
      />

      <FiltersContainer>
        <FormSelect
          value={month}
          options={monthsOptions}
          onChange={(event) => {
            const val = event.target.value;
            setFilter(
              "calendarPage",
              "month",
              val === "all" ? "all" : Number(val),
            );
          }}
        />

        <FormSelect
          value={teamId}
          options={getTeamsOptions({ teams: simplifiedTeams, userTeamId })}
          onChange={(event) => {
            setFilter("calendarPage", "teamId", event.target.value);
          }}
        />
      </FiltersContainer>

      <div className={styles.matchesContainer}>
        {filteredMatches.length === 0 ? (
          <div className="text-muted">{t("noMatches")}</div>
        ) : (
          filteredMatches.map((match) => {
            const matchCompetition = getCompetition(match.competitionId);
            const matchCompetitionState = activeCompetitions?.find(
              (c) => c.id === match.competitionId,
            );
            const matchesInThisRoundCount =
              matchCompetitionState?.matches[match.round - 1]?.length || 0;

            const label = getRoundLabel({
              match,
              rules: matchCompetition!.rules,
              matchesInThisRoundCount,
              translations: {
                round: (round) => tm("round", { round }),
                groupRound: (round) => tm("groupRound", { round }),
                final: tm("final"),
                semiFinal: tm("semiFinal"),
                quarterFinal: tm("quarterFinal"),
                roundOf16: tm("roundOf16"),
                roundOf32: tm("roundOf32"),
              },
            });

            return (
              <MatchRow
                key={match.id}
                match={match}
                roundLabel={label}
                layoutMode={layoutMode}
              />
            );
          })
        )}
      </div>
    </section>
  );
}
