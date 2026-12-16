"use client";

import useGameStore from "../../../stores/useGameStore";
import MatchRow, { getRoundLabel } from "../../../components/rows/match";
import { useMemo } from "react";
import {
  FiltersContainer,
  FormInput,
  FormSelect,
} from "../../../filters/components";

import { monthsOptions } from "../../../filters/selectOptions";
import SectionHeader from "../_components/sectionHeader";
import useFiltersStore from "../../../stores/useFilterStore";
import { getCompetition } from "../../../utils";
import { getCompetitionName } from "../../../filters/labels";
import styles from "./matches.module.css";
import { getLayoutMode } from "../dashboard/_components/matchList";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { AppLocale } from "../../../i18n/locale";
import { getTeamName } from "../../../i18n/teams";

export default function Calendar() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("matchesPage");
  const tcommon = useTranslations("common");
  const tm = useTranslations("matchRow");
  const calendar = useGameStore((state) => state.calendar);
  const teamsDict = useGameStore((state) => state.teams);
  const userTeamId = useGameStore((state) => state.userTeamId);
  const activeCompetitions = useGameStore((state) => state.competitions);
  const { month, teamSearchQuery } = useFiltersStore(
    (state) => state.calendarPage,
  );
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
      const query = teamSearchQuery.trim().toLocaleLowerCase();
      const isTeamMatch =
        !query ||
        [teamsDict[match.homeTeamId], teamsDict[match.awayTeamId]]
          .filter((team) => Boolean(team))
          .some((team) =>
            getTeamName(team!, locale).toLocaleLowerCase().includes(query),
          );
      return isMonthMatch && isCompetitionMatch && isTeamMatch;
    });
  }, [allMatches, competitionId, month, teamSearchQuery, teamsDict]);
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
      return t("noCompetition");
    }
  }, [competitionId, locale, t]);

  const layoutMode = getLayoutMode({ compactWidth: 900 });

  if (!userTeamId) {
    return (
      <p className={styles.emptyState} role="status">
        {t("loading")}
      </p>
    );
  }
  if (!teamsDict[userTeamId]) {
    return (
      <div className={styles.emptyState} role="status">
        <p>{t("noCareer")}</p>
        <Link href="/" className="outline-button">
          {t("backToHome")}
        </Link>
      </div>
    );
  }
  if (!competitionId)
    return (
      <div className={styles.emptyState} role="status">
        <p>{t("selectCompetition")}</p>
      </div>
    );
  if (!calendar || calendar.length === 0) {
    return (
      <p className={styles.emptyState} role="status">
        {t("noCalendar")}
      </p>
    );
  }

  return (
    <section>
      <SectionHeader
        title={t("title")}
        meta={[
          ` — ${competitionName}`,
          teamSearchQuery.trim() ? ` — ${teamSearchQuery.trim()}` : null,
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

        <FormInput
          placeholder={tcommon("searchTeam")}
          value={teamSearchQuery}
          onChange={(event) =>
            setFilter("calendarPage", "teamSearchQuery", event.target.value)
          }
        />
      </FiltersContainer>

      <div className={styles.matchesContainer}>
        {filteredMatches.length === 0 ? (
          <div className="text-muted">{t("noMatches")}</div>
        ) : (
          filteredMatches.map((match) => {
            const matchCompetition = getCompetition(match.competitionId);
            if (!matchCompetition) return null;
            const matchCompetitionState = activeCompetitions?.find(
              (c) => c.id === match.competitionId,
            );
            const matchesInThisRoundCount =
              matchCompetitionState?.matches[match.round - 1]?.length || 0;

            const label = getRoundLabel({
              match,
              rules: matchCompetition.rules,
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
