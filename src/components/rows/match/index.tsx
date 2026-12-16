"use client";
import useGameStore from "../../../stores/useGameStore";
import { Match, Result } from "../../../types/match";
import styles from "./match.module.css";
import { getMatchResult } from "../../../gameEngine/match/progression";
import { getCompetition } from "../../../utils";
import { CompetitionRules } from "../../../types/competition";
import { getCompetitionName } from "../../../filters/labels";
import { TeamBadge } from "../../badges";
import { LayoutMode } from "../../../app/(game)/transfers/page";
import { useLocale, useTranslations } from "next-intl";

interface MatchRowProps {
  match: Match;
  roundLabel: string;
  layoutMode?: LayoutMode;
}

const competitionsClassesMap: Partial<Record<string, string>> = {
  brasileirao: "gold",
  libertadores: "green",
  worldClubs: "gold",
  championsLeague: "red",
  nationsLeague: "red",
  worldCup: "green",
  european_cup: "gold",
};

interface GetRoundLabelProps {
  match: Match;
  rules: CompetitionRules;
  matchesInThisRoundCount: number;
  translations: {
    round: (round: number) => string;
    groupRound: (round: number) => string;
    final: string;
    semiFinal: string;
    quarterFinal: string;
    roundOf16: string;
    roundOf32: string;
  };
}

type RoundLabelKey =
  "final" | "semiFinal" | "quarterFinal" | "roundOf16" | "roundOf32";

const roundLabelByMatchesQuantityMap: Record<number, RoundLabelKey> = {
  1: "final",
  2: "semiFinal",
  4: "quarterFinal",
  8: "roundOf16",
  16: "roundOf32",
};

export const getRoundLabel = ({
  match,
  rules,
  matchesInThisRoundCount,
  translations,
}: GetRoundLabelProps): string => {
  if (rules.format === "league") return translations.round(match.round);
  if (rules.format === "cup") {
    if (rules.hasGroupStage) {
      const groupStageTotalRounds = 3 * (rules.groupStageGamesPerRound || 1);
      if (match.round <= groupStageTotalRounds) {
        return translations.groupRound(match.round);
      }
    }
    const roundLabelKey =
      roundLabelByMatchesQuantityMap[matchesInThisRoundCount];
    return roundLabelKey
      ? translations[roundLabelKey]
      : translations.round(match.round);
  }

  return translations.round(match.round);
};

interface GetResultClass {
  match: Match;
  teamId: string | null;
}
const getResultClass = ({ match, teamId }: GetResultClass) => {
  if (!match.simulated) return "";
  if (!teamId) return "";
  const result = getMatchResult({
    scoredGoals:
      match.homeTeamId === teamId ? match.goals.home : match.goals.away,
    concededGoals:
      match.homeTeamId === teamId ? match.goals.away : match.goals.home,
  });
  const classMap: Record<Result, string> = {
    win: "green-color",
    draw: "yellow-color",
    defeat: "red-color",
  };

  return classMap[result];
};
export default function MatchRow({
  match,
  roundLabel,
  layoutMode = "desktop",
}: MatchRowProps) {
  const locale = useLocale();
  const t = useTranslations("matchRow");
  const tg = useTranslations("game");
  const homeTeam = useGameStore((state) => state.teams[match.homeTeamId]);
  const awayTeam = useGameStore((state) => state.teams[match.awayTeamId]);
  const isCompact = layoutMode !== "desktop";
  const isCard = layoutMode === "card";
  const userTeamId = useGameStore((state) => state.userTeamId);
  const matchCompetition = getCompetition(match.competitionId);
  if (!homeTeam || !awayTeam || !matchCompetition) return null;
  const isHome = match.homeTeamId === userTeamId;
  const isUserInvolved =
    match.homeTeamId === userTeamId || match.awayTeamId === userTeamId;
  const competitionColor = competitionsClassesMap[matchCompetition.id];
  const competitionClass = competitionColor ? competitionColor : "default";
  const [, month, day] = match.date.split("-");
  const formattedDate = `${day}/${month}`;
  const shouldShowRound = !isCard;
  const shouldShowLocalTag = isUserInvolved && !isCompact;
  const shouldShowTeamName = !isCompact;
  return (
    <div className={`${styles.matchRow} ${styles[layoutMode]}`}>
      <div className={styles.matchMeta}>
        <span className={`${styles.competition} ${styles[competitionClass]}`}>
          {getCompetitionName({
            length: 1,
            key: matchCompetition.id,
            locale,
          })}
        </span>
        {shouldShowRound && <span className={styles.label}>{roundLabel}</span>}
      </div>
      <div
        className={`${styles.teamsContainer} ${getResultClass({ match, teamId: userTeamId })}`}
      >
        <TeamBadge
          teamId={homeTeam.id}
          teamShield={homeTeam.shield}
          teamName={homeTeam.name}
          showName={shouldShowTeamName}
        />
        <p>
          {match.simulated ? `${match.goals.home} – ${match.goals.away}` : "×"}
        </p>
        {match.penaltyShootout && (
          <span className={styles.penaltyShootout}>
            {t("penaltyShootout", {
              home: match.penaltyShootout.home,
              away: match.penaltyShootout.away,
            })}
          </span>
        )}
        <TeamBadge
          teamId={awayTeam.id}
          teamShield={awayTeam.shield}
          teamName={awayTeam.name}
          showName={shouldShowTeamName}
        />
      </div>
      {shouldShowLocalTag && (
        <span
          className={`${styles.localTag} ${styles.label} ${isHome ? styles.home : ""}`}
        >
          {isHome ? t("home") : t("away")}
        </span>
      )}
      <span className={`${styles.label} ${styles.date}`}>{formattedDate}</span>
    </div>
  );
}
