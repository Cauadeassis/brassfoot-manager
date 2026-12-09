import React, { useMemo } from "react";
import useGameStore from "../../../../stores/useGameStore";
import { getTeamPosition } from "../../../../gameEngine/managers/standings";
import { formatMoney, overallLimits } from "../../../../utils";
import styles from "../dashboard.module.css";
import { DashBoardComponentProps } from "./miniStandings";
import { getTeamStats } from "../../../../gameEngine/team";
import { CompetitionId } from "../../../../types/competition";
import { getMonthlyPayroll } from "../../../../gameEngine/payroll";
import { useLocale, useTranslations } from "next-intl";

const UserTeamStats = ({
  nationalLeagueName,
  historyKey,
}: DashBoardComponentProps) => {
  const locale = useLocale();
  const t = useTranslations("game");
  const userTeamId = useGameStore((state) => state.userTeamId);
  const teams = useGameStore((state) => state.teams);
  const players = useGameStore((state) => state.players);
  const currentDate = useGameStore((state) => state.currentDate);
  const userTeam = teams[userTeamId!];
  const monthlyPayroll = useMemo(() => {
    if (!userTeam) return 0;
    return getMonthlyPayroll({ team: userTeam, players, currentDate });
  }, [userTeam, players, currentDate]);
  const stats = useMemo(() => {
    if (!userTeam) return null;
    const separatorIndex = historyKey.indexOf("_");
    const season = Number(historyKey.slice(0, separatorIndex));
    const nationalLeagueId = historyKey.slice(
      separatorIndex + 1,
    ) as CompetitionId;
    const teamStats = getTeamStats({
      team: userTeam,
      season,
      competitionId: nationalLeagueId,
    });
    const goalDifference = teamStats.goalsFor - teamStats.goalsAgainst;
    const position = getTeamPosition({
      teams: Object.values(teams),
      teamId: userTeam.id,
      competitionId: nationalLeagueId as CompetitionId,
      season: Number(season),
    });
    const positionColor = [1, 2, 3].includes(position)
      ? "green-color"
      : "yellow-color";
    const overallColor =
      overallLimits.find(({ min }) => userTeam.overall >= min)?.color || "";

    return {
      goalDifference,
      position,
      positionColor,
      overallColor,
    };
  }, [userTeam, teams]);
  if (!userTeam || !stats) return <p>{t("loadingCoach")}</p>;

  return (
    <div className={styles.userTeamStats}>
      <div>
        <p>{t("overall")}</p>
        <span className={stats.overallColor}>{userTeam.overall}</span>
      </div>

      {userTeam.type === "club" && (
        <div>
          <p>{t("leaguePosition", { competition: nationalLeagueName })}</p>
          <span className={stats.positionColor}>
            {formatLeaguePosition(stats.position, locale)}
          </span>
        </div>
      )}
      <div>
        <p>{t("finances")}</p>
        <span className={userTeam.money >= 0 ? "green-color" : "red-color"}>
          {formatMoney(userTeam.money)}
        </span>
      </div>
      {userTeam.type === "club" && (
        <div>
          <p>{t("expenses")}</p>
          <span className="red-color">{formatMoney(monthlyPayroll)}</span>
          <small>{t("monthlyPayroll")}</small>
        </div>
      )}
    </div>
  );
};
export default React.memo(UserTeamStats);

function formatLeaguePosition(position: number, locale: string): string {
  const formattedPosition = new Intl.NumberFormat(locale).format(position);
  if (locale !== "en") return `${formattedPosition}º`;

  const lastTwoDigits = position % 100;
  const suffix =
    lastTwoDigits >= 11 && lastTwoDigits <= 13
      ? "th"
      : position % 10 === 1
        ? "st"
        : position % 10 === 2
          ? "nd"
          : position % 10 === 3
            ? "rd"
            : "th";
  return `${formattedPosition}${suffix}`;
}
