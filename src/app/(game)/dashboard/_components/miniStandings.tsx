import React, { useMemo } from "react";
import useGameStore from "../../../../stores/useGameStore";
import { getStandings } from "../../../../gameEngine/managers/standings";
import StandingsRow from "../../../../components/rows/standings";
import { CompetitionId } from "../../../../types/competition";
import { HistoryKey } from "../../../../types/team";
import { useTranslations } from "next-intl";

export interface DashBoardComponentProps {
  nationalLeagueId: CompetitionId;
  nationalLeagueName: string;
  historyKey: HistoryKey;
}

const MiniStandings = ({
  nationalLeagueName,
  historyKey,
}: DashBoardComponentProps) => {
  const t = useTranslations("game");
  const teams = Object.values(useGameStore((state) => state.teams));
  const firstUnderscoreIndex = historyKey.indexOf("_");
  const season = Number(historyKey.substring(0, firstUnderscoreIndex));
  const competitionId = historyKey.substring(
    firstUnderscoreIndex + 1,
  ) as CompetitionId;

  const topTeams = useMemo(() => {
    return getStandings({
      teams,
      season,
      competitionId,
    }).slice(0, 6);
  }, [teams, historyKey, season, competitionId]);
  return (
    <section>
      <h3>
        Top {topTeams.length} ({nationalLeagueName})
      </h3>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{t("club")}</th>
            <th>{t("goalDifference")}</th>
            <th>{t("points")}</th>
          </tr>
        </thead>
        <tbody>
          {topTeams.map((team, index) => (
            <StandingsRow
              key={team.id}
              team={team}
              index={index}
              historyKey={historyKey}
              variant="mini"
            />
          ))}
        </tbody>
      </table>
    </section>
  );
};
export default React.memo(MiniStandings);
