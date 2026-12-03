import React, { useMemo } from "react";
import styles from "./standings.module.css";
import useGameStore from "../../../../../stores/useGameStore";
import useFiltersStore from "../../../../../stores/useFilterStore";
import COMPETITIONS from "../../../../../data/competitions";
import { isEligible } from "../../../../../gameEngine/generators/season";
import { getStandings } from "../../../../../gameEngine/managers/standings";
import { getCompetitionName } from "../../../../../filters/labels";
import SectionHeader from "../../../_components/sectionHeader";
import StandingsRow from "../../../../../components/rows/standings";
import { HistoryKey } from "../../../../../types/team";
import { useLocale, useTranslations } from "next-intl";

export interface ZoneData {
  colorClass: string;
  rowClass: string;
  label: string;
}

export default function Standings() {
  const locale = useLocale();
  const t = useTranslations("competitions");
  const teams = useGameStore((state) => state.teams);
  const season = useGameStore((state) => state.season);
  const competitionId = useFiltersStore(
    (state) => state.globalFilters.generalCompetitionId,
  );
  const competition = COMPETITIONS.find((c) => c.id === competitionId);

  const filteredTeams = useMemo(() => {
    const allTeams = Object.values(teams);
    if (!competition) return allTeams;
    return allTeams.filter((team) =>
      isEligible({ team, eligibility: competition.eligibility }),
    );
  }, [teams, competition]);

  const divisionAStandings = useMemo(() => {
    if (!competitionId) return [];
    return getStandings({
      teams: filteredTeams,
      season,
      competitionId,
    });
  }, [filteredTeams, season, competitionId]);

  const { rowZones, legendItems } = useMemo(() => {
    const zones: Record<number, ZoneData> = {};
    const legend: ZoneData[] = [];
    const outputs = competition?.output || [];
    let topIdx = 0;
    let topColorIndex = 0;
    const TOP_COLORS = ["blue-color", "green-color"];

    outputs.forEach((targetCompetition) => {
      if (targetCompetition.isRelegation) return;
      const label = getCompetitionName({
        key: targetCompetition.id,
        locale,
      });
      const colorClass = TOP_COLORS[topColorIndex++ % TOP_COLORS.length];
      const rowClass = "greenHighlight";
      const startIdx = topIdx;
      const endIdx = startIdx + targetCompetition.slots;
      for (let i = startIdx; i < endIdx; i++) {
        zones[i] = { colorClass, rowClass, label };
      }
      legend.push({ colorClass, rowClass, label });
      topIdx += targetCompetition.slots;
    });

    const relegationOutput = outputs.find(
      (targetCompetition) => targetCompetition.isRelegation,
    );
    if (relegationOutput) {
      const label = getCompetitionName({
        key: relegationOutput.id,
        locale,
      });
      const startIdx = Math.max(
        0,
        divisionAStandings.length - relegationOutput.slots,
      );
      for (let i = startIdx; i < divisionAStandings.length; i++) {
        zones[i] = {
          colorClass: "red-color",
          rowClass: "redHighlight",
          label,
        };
      }
      legend.push({
        colorClass: "red-color",
        rowClass: "redHighlight",
        label,
      });
    }

    return { rowZones: zones, legendItems: legend };
  }, [competition, divisionAStandings.length, locale]);

  if (!competitionId) {
    return (
      <div>
        <p>{t("selectOne")}</p>
      </div>
    );
  }

  const historyKey = `${season}_${competitionId}` as HistoryKey;

  return (
    <section className={styles.standingsSection}>
      <SectionHeader title={t("classifications")} />
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{t("team")}</th>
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
          {divisionAStandings.length === 0 ? (
            <tr>
              <td colSpan={9}>{t("noTeams")}</td>
            </tr>
          ) : (
            divisionAStandings.map((team, index) => (
              <StandingsRow
                key={team.id}
                team={team}
                index={index}
                historyKey={historyKey}
                variant="full"
                zone={rowZones[index]}
              />
            ))
          )}
        </tbody>
      </table>

      {legendItems.length > 0 && (
        <div className="legenda-da-tabela">
          {legendItems.map((item, idx) => (
            <p key={`${item.label}-${idx}`}>
              <span className={item.colorClass}>■</span> {item.label}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
